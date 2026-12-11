import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import BranchCashTransaction from '@/models/BranchCashTransaction';
import Branch from '@/models/Branch';
import { resolveBranchId } from '@/lib/resolveBranch';

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get('branchId') || (session.user as any).branch;
    const mode = searchParams.get('mode') || (searchParams.get('date') ? 'single' : 'all');
    const dateStr = searchParams.get('date');
    const monthStr = searchParams.get('month');
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');
    const typeFilter = searchParams.get('type') || 'all';
    const search = (searchParams.get('search') || '').trim();
    const exportAll = searchParams.get('exportAll') === 'true';

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '15', 10) || 15));

    if (!branchId) {
      return NextResponse.json({ error: 'Please enter Branch ID' }, { status: 400 });
    }

    const resolvedBranchId = await resolveBranchId(branchId);
    if (!resolvedBranchId) {
      return NextResponse.json({ error: 'Invalid Branch ID or Code' }, { status: 400 });
    }

    const branch = await Branch.findById(resolvedBranchId).select('name code logisticId currentCashBalance').lean();
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    const userBranch = (session.user as any).branch;

    if (userRole === 'superadmin' || userRole === 'admin') {
      // Full access
    } else if (userRole === 'logistic') {
      if (branch.logisticId?.toString() !== userId) {
        return NextResponse.json({ error: 'Unauthorized branch access' }, { status: 403 });
      }
    } else if (userRole === 'branch_user' || userRole === 'branch') {
      if (branch._id.toString() !== userBranch && branch.code !== userBranch) {
        return NextResponse.json({ error: 'Unauthorized branch access' }, { status: 403 });
      }
    } else {
      return NextResponse.json({ error: 'Unauthorized role' }, { status: 403 });
    }

    const basePeriodQuery: any = {
      branch: new mongoose.Types.ObjectId(resolvedBranchId),
      isDeleted: false,
    };

    let rangeStart: Date | null = null;
    if (mode === 'month' && monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
      const [y, m] = monthStr.split('-').map(Number);
      rangeStart = new Date(y, m - 1, 1, 0, 0, 0, 0);
      const rangeEnd = new Date(y, m, 0, 23, 59, 59, 999);
      basePeriodQuery.date = { $gte: rangeStart, $lte: rangeEnd };
    } else if ((mode === 'range' || mode === 'all') && (startDateStr || endDateStr)) {
      const dateFilter: any = {};
      if (startDateStr) {
        rangeStart = new Date(startDateStr);
        rangeStart.setHours(0, 0, 0, 0);
        dateFilter.$gte = rangeStart;
      }
      if (endDateStr) {
        const rangeEnd = new Date(endDateStr);
        rangeEnd.setHours(23, 59, 59, 999);
        dateFilter.$lte = rangeEnd;
      }
      if (Object.keys(dateFilter).length > 0) {
        basePeriodQuery.date = dateFilter;
      }
    } else if (mode === 'single') {
      const targetDate = dateStr ? new Date(dateStr) : new Date();
      rangeStart = new Date(targetDate);
      rangeStart.setHours(0, 0, 0, 0);
      const rangeEnd = new Date(targetDate);
      rangeEnd.setHours(23, 59, 59, 999);
      basePeriodQuery.date = { $gte: rangeStart, $lte: rangeEnd };
    }

    // Filtered query (type + search) for table rows & pagination
    const tableQuery: any = { ...basePeriodQuery };
    if (typeFilter === 'credit' || typeFilter === 'debit') {
      tableQuery.type = typeFilter;
    }
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      tableQuery.$or = [{ description: rx }, { referenceType: rx }];
    }

    const sortDir = mode === 'single' ? 1 : -1;

    // Fast MongoDB aggregation for Period Summary + O(1) first/last/prev queries + paginated slice
    const [periodSummaryAgg, firstInPeriod, lastInPeriod, lastBeforeRange, totalCount, transactions] =
      await Promise.all([
        BranchCashTransaction.aggregate([
          { $match: basePeriodQuery },
          {
            $group: {
              _id: '$type',
              total: { $sum: '$amount' },
            },
          },
        ]),
        BranchCashTransaction.findOne(basePeriodQuery)
          .sort({ date: 1, _id: 1 })
          .select('type amount balanceAfter')
          .lean(),
        BranchCashTransaction.findOne(basePeriodQuery)
          .sort({ date: -1, _id: -1 })
          .select('balanceAfter')
          .lean(),
        rangeStart
          ? BranchCashTransaction.findOne({
              branch: basePeriodQuery.branch,
              date: { $lt: rangeStart },
              isDeleted: false,
            })
              .sort({ date: -1, _id: -1 })
              .select('balanceAfter')
              .lean()
          : Promise.resolve(null),
        BranchCashTransaction.countDocuments(tableQuery),
        (exportAll
          ? BranchCashTransaction.find(tableQuery)
              .sort({ date: sortDir, _id: sortDir })
              .limit(2000)
          : BranchCashTransaction.find(tableQuery)
              .sort({ date: sortDir, _id: sortDir })
              .skip((page - 1) * limit)
              .limit(limit)
        )
          .select('date type amount referenceType description balanceAfter')
          .lean(),
      ]);

    let totalIn = 0;
    let totalOut = 0;
    for (const row of periodSummaryAgg) {
      if (row._id === 'credit') totalIn = row.total || 0;
      if (row._id === 'debit') totalOut = row.total || 0;
    }

    let openingBalance = 0;
    let closingBalance = 0;
    if (firstInPeriod && lastInPeriod) {
      openingBalance =
        firstInPeriod.type === 'credit'
          ? firstInPeriod.balanceAfter - firstInPeriod.amount
          : firstInPeriod.balanceAfter + firstInPeriod.amount;
      closingBalance = lastInPeriod.balanceAfter;
    } else if (lastBeforeRange) {
      openingBalance = lastBeforeRange.balanceAfter;
      closingBalance = lastBeforeRange.balanceAfter;
    }

    return NextResponse.json({
      branchName: branch?.name,
      date: (rangeStart || new Date()).toISOString(),
      openingBalance,
      totalIn,
      totalOut,
      closingBalance,
      transactions,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error: any) {
    console.error('Error fetching ledger:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

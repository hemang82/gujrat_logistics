import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Challan from '@/models/Challan';
import Branch from '@/models/Branch';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import LorryHire from '@/models/LorryHire';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    if (!Branch || !Vehicle || !Driver) console.warn('Models not loaded');

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const dateFilter = searchParams.get('date') || 'all'; // 'all' | '7d' | YYYY-MM-DD
    const statusFilter = searchParams.get('status') || 'all'; // all | pending | delivered
    const methodFilter = searchParams.get('method') || 'all'; // all | qr | manual
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '15', 10)));
    const skip = (page - 1) * limit;

    const baseQuery: any = { isDeleted: false };
    const userRole = (session.user as any).role;

    if (userRole === 'logistic') {
      baseQuery.logisticId = (session.user as any).id;
    } else if ((session.user as any).logisticId) {
      baseQuery.logisticId = (session.user as any).logisticId;
      if ((userRole === 'branch' || userRole === 'branch_user') && (session.user as any).branch) {
        baseQuery.branch = (session.user as any).branch;
      }
    }

    // Date filter: 'all', '7d', or specific YYYY-MM-DD (in IST +05:30)
    if (dateFilter === '7d') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      baseQuery.challanDate = { $gte: sevenDaysAgo };
    } else if (dateFilter && dateFilter !== 'all') {
      const start = new Date(`${dateFilter}T00:00:00+05:30`);
      const end = new Date(`${dateFilter}T23:59:59.999+05:30`);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        baseQuery.challanDate = { $gte: start, $lte: end };
      }
    }

    // KPI counts computed over baseQuery (for the selected date/scope)
    const [totalDispatched, qrReceived, manualReceived, pendingCount] = await Promise.all([
      Challan.countDocuments(baseQuery),
      Challan.countDocuments({ ...baseQuery, status: 'delivered', receiveMethod: 'qr' }),
      Challan.countDocuments({ ...baseQuery, status: 'delivered', receiveMethod: 'manual' }),
      Challan.countDocuments({ ...baseQuery, status: { $in: ['pending', 'in_transit'] } }),
    ]);

    const query: any = { ...baseQuery };

    if (statusFilter === 'pending') {
      query.status = { $in: ['pending', 'in_transit'] };
    } else if (statusFilter === 'delivered') {
      query.status = 'delivered';
    }

    if (methodFilter === 'qr') {
      query.receiveMethod = 'qr';
    } else if (methodFilter === 'manual') {
      query.receiveMethod = 'manual';
    }

    if (search) {
      query.challanNumber = new RegExp(search, 'i');
    }

    const totalCount = await Challan.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    const challans = await Challan.find(query)
      .sort({ challanDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('branch', 'name code')
      .populate('memoDestinationBranch', 'name code')
      .populate('truckNo', 'vehicleNumber')
      .populate('driverName', 'name phone')
      .lean();

    const challanIds = challans.map((c: any) => c._id);
    const lorryHires = challanIds.length > 0
      ? await LorryHire.find({ challans: { $in: challanIds }, isDeleted: false })
          .select('challans createdAt voucherNo')
          .lean()
      : [];

    const lhByChallanId = new Map<string, { createdAt: any; voucherNo: string }>();
    lorryHires.forEach((lh: any) => {
      (lh.challans || []).forEach((cid: any) => {
        lhByChallanId.set(String(cid), { createdAt: lh.createdAt, voucherNo: lh.voucherNo });
      });
    });

    const enrichedChallans = challans.map((c: any) => {
      const lh = lhByChallanId.get(String(c._id));
      return {
        ...c,
        lorryHireAt: c.inTransitAt || lh?.createdAt || null,
        lorryHireVoucherNo: lh?.voucherNo || null,
      };
    });

    return NextResponse.json({
      challans: enrichedChallans,
      totalCount,
      totalPages,
      currentPage: page,
      stats: {
        totalDispatched,
        qrReceived,
        manualReceived,
        pending: pendingCount,
      },
    });
  } catch (error) {
    console.error('Error fetching dispatch tracking challans:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

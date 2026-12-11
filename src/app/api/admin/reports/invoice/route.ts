import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Invoice from '@/models/Invoice';
import Client from '@/models/Client';
import Booking from '@/models/Booking';
import { getCurrentMonthStartIst, getInvoiceDisplayState } from '@/lib/invoiceStatusUtils';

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
    Client.init();
    Booking.init();

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const status = searchParams.get('status');
    const party = (searchParams.get('party') || '').trim();
    const search = searchParams.get('search');
    const exportAll = searchParams.get('exportAll') === 'true';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '15', 10) || 15));

    const role = (session.user as any)?.role;
    const userLogisticId = role === 'logistic' ? (session.user as any)?.id : (session.user as any)?.logisticId;

    const scopeQuery: any = { isDeleted: { $ne: true } };
    if (role === 'logistic' || userLogisticId) {
      scopeQuery.logisticId = new mongoose.Types.ObjectId(userLogisticId);
    }

    const query: any = { ...scopeQuery };

    if (startDate || endDate) {
      query.invoiceDate = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.invoiceDate.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.invoiceDate.$lte = end;
      }
    }

    if (party && party !== 'all') {
      query.clientName = { $regex: `^${escapeRegex(party)}$`, $options: 'i' };
    }

    const startOfCurrentMonth = getCurrentMonthStartIst();

    if (status && status !== 'all') {
      if (status === 'running') {
        query.$and = [...(query.$and || []), { status: 'unpaid', invoiceDate: { $gte: startOfCurrentMonth } }];
      } else if (status === 'unpaid') {
        query.$and = [...(query.$and || []), { status: 'unpaid', invoiceDate: { $lt: startOfCurrentMonth } }];
      } else {
        query.status = status;
      }
    }

    if (search && search.trim()) {
      const s = escapeRegex(search.trim());
      query.$or = [
        { invoiceNumber: { $regex: s, $options: 'i' } },
        { clientName: { $regex: s, $options: 'i' } },
        { clientPhone: { $regex: s, $options: 'i' } },
        { clientGst: { $regex: s, $options: 'i' } },
      ];
    }

    const [partiesAgg, totalsAgg, totalCount, invoices] = await Promise.all([
      Invoice.aggregate([
        { $match: scopeQuery },
        {
          $group: {
            _id: '$clientName',
            billed: { $sum: '$grandTotal' },
            paid: { $sum: '$amountPaid' },
            due: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $lt: ['$invoiceDate', startOfCurrentMonth] },
                      { $ne: ['$status', 'paid'] },
                    ],
                  },
                  { $max: [0, { $subtract: ['$grandTotal', { $ifNull: ['$amountPaid', 0] }] }] },
                  0,
                ],
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Invoice.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            grandBilledAmount: { $sum: '$grandTotal' },
            grandPaidAmount: { $sum: '$amountPaid' },
            grandDueAmount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $lt: ['$invoiceDate', startOfCurrentMonth] },
                      { $ne: ['$status', 'paid'] },
                    ],
                  },
                  { $max: [0, { $subtract: ['$grandTotal', { $ifNull: ['$amountPaid', 0] }] }] },
                  0,
                ],
              },
            },
            grandGstAmount: { $sum: '$totalGst' },
          },
        },
      ]),
      Invoice.countDocuments(query),
      (exportAll
        ? Invoice.find(query).sort({ invoiceDate: -1, createdAt: -1 }).limit(2000)
        : Invoice.find(query)
            .sort({ invoiceDate: -1, createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
      )
        .populate('client', 'name phone gstNumber companyName')
        .populate({
          path: 'bookings',
          select: 'material items charges lrNumber',
        })
        .lean(),
    ]);

    let pagePkgs = 0;
    let pageWeight = 0;

    const formatted = invoices.map((inv: any) => {
      const total = Number(inv.grandTotal) || 0;
      const paid = Number(inv.amountPaid) || 0;
      const gst = Number(inv.totalGst) || 0;
      const displayState = getInvoiceDisplayState(inv.status, inv.invoiceDate, total, paid);

      let pkgs = 0;
      let weight = 0;
      if (inv.bookings && Array.isArray(inv.bookings)) {
        inv.bookings.forEach((b: any) => {
          if (b.items && Array.isArray(b.items) && b.items.length > 0) {
            pkgs += b.items.reduce((s: number, it: any) => s + (Number(it.packages) || 0), 0);
            weight += b.items.reduce((s: number, it: any) => s + (Number(it.weight) || 0), 0);
          } else if (b.material) {
            pkgs += Number(b.material.quantity) || 1;
            weight += Number(b.material.weight) || 0;
          }
        });
      }

      pagePkgs += pkgs;
      pageWeight += weight;

      return {
        _id: inv._id.toString(),
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        clientName: inv.client?.companyName || inv.clientName || 'N/A',
        clientPhone: inv.clientPhone || inv.client?.phone || '',
        clientGst: inv.clientGst || inv.client?.gstNumber || '',
        lrCount: inv.bookings?.length || 0,
        pkgs,
        weight,
        totalFreight: Number(inv.totalFreight) || 0,
        totalGst: gst,
        grandTotal: total,
        amountPaid: paid,
        amountDue: displayState.dueAmount,
        runningBalance: displayState.runningBalance,
        isCurrentMonth: displayState.isCurrentMonth,
        displayStatus: displayState.displayStatus,
        displayLabel: displayState.label,
        status: inv.status || 'unpaid',
      };
    });

    const t = totalsAgg[0] || {
      grandBilledAmount: 0,
      grandPaidAmount: 0,
      grandDueAmount: 0,
      grandGstAmount: 0,
    };
    const grandBilledAmount = t.grandBilledAmount || 0;
    const grandPaidAmount = t.grandPaidAmount || 0;
    const grandDueAmount = t.grandDueAmount || 0;

    return NextResponse.json({
      success: true,
      parties: partiesAgg.map((p: any) => ({
        name: p._id,
        due: p.due || 0,
        count: p.count || 0,
      })),
      kpis: {
        totalInvoices: totalCount,
        grandBilledAmount,
        grandPaidAmount,
        grandDueAmount,
        grandGstAmount: t.grandGstAmount || 0,
        grandPkgs: pagePkgs,
        grandWeight: pageWeight,
      },
      records: formatted,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error: any) {
    console.error('Error generating Invoice report:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

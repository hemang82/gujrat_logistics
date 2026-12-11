import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Invoice from '@/models/Invoice';
import Booking from '@/models/Booking';
import Branch from '@/models/Branch';
import { addCashTransaction } from '@/lib/ledgerUtils';

async function recordTbbPaymentInRojmel({
  invoice,
  deltaAmount,
  session,
  mode,
  note,
}: {
  invoice: any;
  deltaAmount: number;
  session: any;
  mode?: string;
  note?: string;
}) {
  if (!deltaAmount || deltaAmount <= 0) return;

  let branchId = (session?.user as any)?.branch ? String((session.user as any).branch) : '';
  if (!branchId && Array.isArray(invoice.bookings) && invoice.bookings.length > 0) {
    const firstBooking: any = await Booking.findById(invoice.bookings[0])
      .select('bookingBranch branch')
      .lean();
    branchId = String(firstBooking?.bookingBranch || firstBooking?.branch || '');
  }
  if (!branchId && invoice.logisticId) {
    const firstBranch: any = await Branch.findOne({
      logisticId: invoice.logisticId,
      isDeleted: { $ne: true },
    })
      .select('_id')
      .lean();
    branchId = String(firstBranch?._id || '');
  }
  if (!branchId) return;

  const extra = [mode && mode !== 'Cash' ? mode : '', note || ''].filter(Boolean).join(' - ');
  await addCashTransaction({
    branchId,
    logisticId: invoice.logisticId ? String(invoice.logisticId) : undefined,
    type: 'credit',
    amount: deltaAmount,
    referenceType: 'CashCollection',
    referenceId: invoice._id.toString(),
    description: `TBB Invoice Payment: ${invoice.invoiceNumber} (${invoice.clientName})${extra ? ` [${extra}]` : ''}`,
    createdBy: (session?.user as any)?.id,
  });
}

function buildPaymentEntry({
  deltaAmount,
  session,
  mode,
  note,
  paidAt,
}: {
  deltaAmount: number;
  session: any;
  mode?: string;
  note?: string;
  paidAt?: string;
}) {
  return {
    amount: deltaAmount,
    paidAt: paidAt ? new Date(paidAt) : new Date(),
    mode: mode ? String(mode).trim() : 'Cash',
    note: note ? String(note).trim() : '',
    recordedBy: (session?.user as any)?.id || undefined,
    recordedByName: (session?.user as any)?.name || '',
  };
}

function calcInvoiceTotals(allBookings: any[]) {
  let totalFreight = 0;
  let totalHamali = 0;
  let totalSurcharge = 0;
  let totalGst = 0;
  let grandTotal = 0;
  for (const b of allBookings) {
    const c = b?.charges || {};
    totalFreight += Number(c.freightAmount) || 0;
    totalHamali += Number(c.hamali) || 0;
    totalSurcharge +=
      (Number(c.pf) || 0) +
      (Number(c.ddCharge) || 0) +
      (Number(c.localCollection) || 0) +
      (Number(c.biltyCharge) || 0);
    totalGst += Number(c.gstAmount) || 0;
    grandTotal += Number(c.totalAmount) || 0;
  }
  return { totalFreight, totalHamali, totalSurcharge, totalGst, grandTotal };
}

function resolveStatus(amountPaid: number, grandTotal: number): 'unpaid' | 'partial' | 'paid' {
  if (amountPaid >= grandTotal && grandTotal > 0) return 'paid';
  if (amountPaid > 0) return 'partial';
  return 'unpaid';
}

async function fetchMergeableInvoices(currentInvoice: any) {
  const query: any = {
    _id: { $ne: currentInvoice._id },
    isDeleted: { $ne: true },
    status: { $ne: 'paid' },
  };
  if (currentInvoice.logisticId) {
    query.logisticId = currentInvoice.logisticId;
  }
  return Invoice.find(query)
    .select('invoiceNumber clientName grandTotal amountPaid invoiceDate bookings')
    .sort({ invoiceDate: -1 })
    .lean();
}

async function fetchAddableBookings(currentInvoice: any) {
  const invFilter: any = { isDeleted: { $ne: true } };
  if (currentInvoice.logisticId) invFilter.logisticId = currentInvoice.logisticId;
  const activeInvoices = await Invoice.find(invFilter).select('bookings').lean();
  const usedIds = activeInvoices.flatMap((inv: any) => inv.bookings || []);

  const bookingFilter: any = {
    isDeleted: { $ne: true },
    status: { $ne: 'cancelled' },
    _id: { $nin: usedIds },
  };
  if (currentInvoice.logisticId) bookingFilter.logisticId = currentInvoice.logisticId;

  return Booking.find(bookingFilter)
    .select('lrNumber bookingDate consignor consignee charges paymentCondition')
    .sort({ bookingDate: -1 })
    .limit(200)
    .lean();
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();

    const invoice = await Invoice.findById(id)
      .populate({
        path: 'bookings',
        populate: [
          { path: 'bookingBranch', select: 'name code' },
          { path: 'destinationBranch', select: 'name code' },
        ],
      })
      .lean();

    if (!invoice || (invoice as any).isDeleted) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const [mergeableInvoices, addableBookings] = await Promise.all([
      fetchMergeableInvoices(invoice),
      fetchAddableBookings(invoice),
    ]);

    return NextResponse.json({ success: true, invoice, mergeableInvoices, addableBookings });
  } catch (error: any) {
    console.error('Get Invoice Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();

    const body = await req.json();
    const invoice = await Invoice.findById(id);
    if (!invoice || invoice.isDeleted) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    if (body.clientName !== undefined) invoice.clientName = String(body.clientName).trim();
    if (body.clientPhone !== undefined) invoice.clientPhone = String(body.clientPhone).trim();
    if (body.clientGst !== undefined) invoice.clientGst = String(body.clientGst).trim().toUpperCase();
    if (body.clientAddress !== undefined) invoice.clientAddress = String(body.clientAddress).trim();
    if (body.invoiceDate) invoice.invoiceDate = new Date(body.invoiceDate);
    if (body.dueDate) invoice.dueDate = new Date(body.dueDate);

    if (Array.isArray(body.bookings)) {
      invoice.bookings = body.bookings;
      const allBookings = await Booking.find({
        _id: { $in: body.bookings },
        isDeleted: { $ne: true },
      }).lean();

      let totalFreight = 0;
      let totalHamali = 0;
      let totalSurcharge = 0;
      let totalGst = 0;
      let grandTotal = 0;
      for (const b of allBookings as any[]) {
        const c = b?.charges || {};
        totalFreight += Number(c.freightAmount) || 0;
        totalHamali += Number(c.hamali) || 0;
        totalSurcharge +=
          (Number(c.pf) || 0) +
          (Number(c.ddCharge) || 0) +
          (Number(c.localCollection) || 0) +
          (Number(c.biltyCharge) || 0);
        totalGst += Number(c.gstAmount) || 0;
        grandTotal += Number(c.totalAmount) || 0;
      }
      invoice.totalFreight = totalFreight;
      invoice.totalHamali = totalHamali;
      invoice.totalSurcharge = totalSurcharge;
      invoice.totalGst = totalGst;
      invoice.grandTotal = grandTotal;
    }

    const prevPaid = Number(invoice.amountPaid) || 0;
    if (body.amountPaid !== undefined) {
      invoice.amountPaid = Math.max(0, Number(body.amountPaid) || 0);
    }

    if (body.status && ['unpaid', 'partial', 'paid'].includes(body.status)) {
      invoice.status = body.status;
    } else if (invoice.amountPaid >= invoice.grandTotal && invoice.grandTotal > 0) {
      invoice.status = 'paid';
    } else if (invoice.amountPaid > 0) {
      invoice.status = 'partial';
    } else {
      invoice.status = 'unpaid';
    }

    const delta = (Number(invoice.amountPaid) || 0) - prevPaid;
    if (delta > 0) {
      const entry = buildPaymentEntry({
        deltaAmount: delta,
        session,
        mode: body.paymentMode,
        note: body.paymentNote,
        paidAt: body.paymentDate,
      });
      const hist = Array.isArray((invoice as any).paymentHistory)
        ? [...(invoice as any).paymentHistory, entry]
        : [entry];
      (invoice as any).paymentHistory = hist;
      invoice.markModified('paymentHistory');
    }

    await invoice.save();
    if (delta > 0) {
      await Invoice.updateOne(
        { _id: invoice._id },
        { $set: { paymentHistory: (invoice as any).paymentHistory } },
        { strict: false }
      );
      await recordTbbPaymentInRojmel({
        invoice,
        deltaAmount: delta,
        session,
        mode: body.paymentMode,
        note: body.paymentNote,
      });
    }
    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    console.error('Update Invoice Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();
    
    const body = await req.json();
    const { amountPaid } = body;

    if (amountPaid === undefined || amountPaid < 0) {
      return NextResponse.json({ error: 'Please enter Valid amountPaid' }, { status: 400 });
    }

    const invoice = await Invoice.findById(id);
    if (!invoice || invoice.isDeleted) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const prevPaid = Number(invoice.amountPaid) || 0;
    invoice.amountPaid = amountPaid;

    if (invoice.amountPaid >= invoice.grandTotal) {
      invoice.status = 'paid';
    } else if (invoice.amountPaid > 0) {
      invoice.status = 'partial';
    } else {
      invoice.status = 'unpaid';
    }

    const delta = (Number(invoice.amountPaid) || 0) - prevPaid;
    if (delta > 0) {
      const entry = buildPaymentEntry({
        deltaAmount: delta,
        session,
        mode: body.paymentMode,
        note: body.paymentNote,
        paidAt: body.paymentDate,
      });
      const hist = Array.isArray((invoice as any).paymentHistory)
        ? [...(invoice as any).paymentHistory, entry]
        : [entry];
      (invoice as any).paymentHistory = hist;
      invoice.markModified('paymentHistory');
    }

    await invoice.save();

    if (delta > 0) {
      await Invoice.updateOne(
        { _id: invoice._id },
        { $set: { paymentHistory: (invoice as any).paymentHistory } },
        { strict: false }
      );
      await recordTbbPaymentInRojmel({
        invoice,
        deltaAmount: delta,
        session,
        mode: body.paymentMode,
        note: body.paymentNote,
      });
    }

    return NextResponse.json({ success: true, data: invoice }, { status: 200 });
  } catch (error: any) {
    console.error('Update Invoice Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();

    const { sourceInvoiceId } = await req.json();
    if (!sourceInvoiceId || sourceInvoiceId === id) {
      return NextResponse.json({ error: 'Select a valid invoice to merge' }, { status: 400 });
    }

    const [targetInvoice, sourceInvoice] = await Promise.all([
      Invoice.findById(id),
      Invoice.findById(sourceInvoiceId),
    ]);

    if (!targetInvoice || targetInvoice.isDeleted) {
      return NextResponse.json({ error: 'Target invoice not found' }, { status: 404 });
    }
    if (!sourceInvoice || sourceInvoice.isDeleted) {
      return NextResponse.json({ error: 'Source invoice not found or already merged' }, { status: 404 });
    }
    if (
      targetInvoice.logisticId &&
      sourceInvoice.logisticId &&
      targetInvoice.logisticId.toString() !== sourceInvoice.logisticId.toString()
    ) {
      return NextResponse.json({ error: 'Cannot merge invoices across different companies' }, { status: 403 });
    }

    const existingSet = new Set(targetInvoice.bookings.map((b) => b.toString()));
    for (const bId of sourceInvoice.bookings) {
      if (!existingSet.has(bId.toString())) {
        targetInvoice.bookings.push(bId);
        existingSet.add(bId.toString());
      }
    }

    const allBookings = await Booking.find({
      _id: { $in: targetInvoice.bookings },
      isDeleted: { $ne: true },
    }).lean();

    const totals = calcInvoiceTotals(allBookings);
    targetInvoice.totalFreight = totals.totalFreight;
    targetInvoice.totalHamali = totals.totalHamali;
    targetInvoice.totalSurcharge = totals.totalSurcharge;
    targetInvoice.totalGst = totals.totalGst;
    targetInvoice.grandTotal = totals.grandTotal;
    targetInvoice.amountPaid =
      (Number(targetInvoice.amountPaid) || 0) + (Number(sourceInvoice.amountPaid) || 0);
    targetInvoice.status = resolveStatus(targetInvoice.amountPaid, targetInvoice.grandTotal);

    const existingMerged = new Set<string>(
      (targetInvoice as any).mergedInvoiceNumbers || targetInvoice.get('mergedInvoiceNumbers') || []
    );
    if (sourceInvoice.invoiceNumber) existingMerged.add(sourceInvoice.invoiceNumber);
    const sourceMerged = (sourceInvoice as any).mergedInvoiceNumbers || sourceInvoice.get('mergedInvoiceNumbers') || [];
    for (const prevNo of sourceMerged) {
      if (prevNo) existingMerged.add(prevNo);
    }
    const mergedList = Array.from(existingMerged);
    targetInvoice.mergedInvoiceNumbers = mergedList;

    const targetHistory = Array.isArray((targetInvoice as any).paymentHistory)
      ? [...(targetInvoice as any).paymentHistory]
      : [];
    const sourceHistory = Array.isArray((sourceInvoice as any).paymentHistory)
      ? (sourceInvoice as any).paymentHistory
      : [];
    const combinedHistory = [...targetHistory, ...sourceHistory].sort(
      (a: any, b: any) => new Date(a.paidAt || 0).getTime() - new Date(b.paidAt || 0).getTime()
    );
    (targetInvoice as any).paymentHistory = combinedHistory;
    targetInvoice.markModified('paymentHistory');

    await targetInvoice.save();
    await Invoice.updateOne(
      { _id: targetInvoice._id },
      { $set: { mergedInvoiceNumbers: mergedList, paymentHistory: combinedHistory } },
      { strict: false }
    );

    sourceInvoice.isDeleted = true;
    sourceInvoice.bookings = [];
    await sourceInvoice.save();

    const [populatedInvoice, mergeableInvoices] = await Promise.all([
      Invoice.findById(id)
        .populate({
          path: 'bookings',
          populate: [
            { path: 'bookingBranch', select: 'name code' },
            { path: 'destinationBranch', select: 'name code' },
          ],
        })
        .lean(),
      fetchMergeableInvoices(targetInvoice),
    ]);

    return NextResponse.json({
      success: true,
      message: `Merged ${sourceInvoice.invoiceNumber} into ${targetInvoice.invoiceNumber}`,
      invoice: populatedInvoice,
      mergeableInvoices,
    });
  } catch (error: any) {
    console.error('Merge Invoice Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

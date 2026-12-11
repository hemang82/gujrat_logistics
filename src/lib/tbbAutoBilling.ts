import mongoose from 'mongoose';
import Booking from '@/models/Booking';
import Invoice from '@/models/Invoice';
import Client from '@/models/Client';
import Branch from '@/models/Branch';
import User from '@/models/User';

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function calcInvoiceTotals(bookings: any[]) {
  let totalFreight = 0;
  let totalHamali = 0;
  let totalSurcharge = 0;
  let totalGst = 0;
  let grandTotal = 0;

  for (const b of bookings) {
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

/**
 * Automatically adds delivered TBB bookings into the Consignor's
 * month-wise open Invoice (1st to last day of the booking's month).
 * Creates a new monthly Invoice if none exists for that party & month.
 */
export async function syncDeliveredTbbToMonthlyInvoice(
  bookingIds: (string | mongoose.Types.ObjectId)[]
) {
  if (!bookingIds || bookingIds.length === 0) return;

  const tbbBookings = await Booking.find({
    _id: { $in: bookingIds },
    paymentCondition: 'tbb',
    status: 'delivered',
    isDeleted: { $ne: true },
  }).lean();

  for (const b of tbbBookings as any[]) {
    const alreadyInvoiced = await Invoice.exists({
      bookings: b._id,
      isDeleted: { $ne: true },
    });
    if (alreadyInvoiced) continue;

    const clientName = String(b?.consignor?.name || '').trim();
    if (!clientName) continue;

    const refDate = b.bookingDate ? new Date(b.bookingDate) : new Date();
    const year = refDate.getFullYear();
    const month = refDate.getMonth();
    const startOfMonth = new Date(year, month, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const existingQuery: any = {
      isDeleted: { $ne: true },
      status: { $ne: 'paid' },
      clientName: { $regex: `^${escapeRegex(clientName)}$`, $options: 'i' },
      invoiceDate: { $gte: startOfMonth, $lte: endOfMonth },
    };
    if (b.logisticId) {
      existingQuery.logisticId = b.logisticId;
    }

    const existingInvoice = await Invoice.findOne(existingQuery).sort({ createdAt: -1 });

    if (existingInvoice) {
      if (!existingInvoice.bookings.some((id) => id.toString() === b._id.toString())) {
        existingInvoice.bookings.push(b._id);
      }
      const allBookings = await Booking.find({
        _id: { $in: existingInvoice.bookings },
        isDeleted: { $ne: true },
      }).lean();
      const totals = calcInvoiceTotals(allBookings);
      existingInvoice.totalFreight = totals.totalFreight;
      existingInvoice.totalHamali = totals.totalHamali;
      existingInvoice.totalSurcharge = totals.totalSurcharge;
      existingInvoice.totalGst = totals.totalGst;
      existingInvoice.grandTotal = totals.grandTotal;
      await existingInvoice.save();
    } else {
      const clientDoc = await Client.findOne({
        ...(b.logisticId ? { logisticId: b.logisticId } : {}),
        name: { $regex: `^${escapeRegex(clientName)}$`, $options: 'i' },
        isDeleted: { $ne: true },
      }).lean();

      const branchId = b.bookingBranch || b.branch;
      const [branchDoc, logisticDoc] = await Promise.all([
        branchId ? Branch.findById(branchId).select('name code').lean() : null,
        b.logisticId ? User.findById(b.logisticId).select('companyName name').lean() : null,
      ]);

      const companyRaw = String((logisticDoc as any)?.companyName || (logisticDoc as any)?.name || 'TL').trim();
      const companyWords = companyRaw.split(/\s+/).filter(Boolean);
      const companyCode = (
        companyWords.length >= 2
          ? `${companyWords[0][0]}${companyWords[1][0]}`
          : companyRaw.slice(0, 2)
      ).toUpperCase();

      const branchRaw = String((branchDoc as any)?.name || (branchDoc as any)?.code || 'BRN').trim();
      const branchCode = branchRaw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'BRN';

      const prefix = `${companyCode}/${branchCode}`;
      const lastInv = await Invoice.findOne({
        invoiceNumber: { $regex: `^${escapeRegex(prefix)}/\\d+$` },
      })
        .sort({ createdAt: -1 })
        .select('invoiceNumber')
        .lean();
      const lastNum = lastInv?.invoiceNumber
        ? parseInt(String(lastInv.invoiceNumber).split('/').pop() || '0', 10)
        : 0;
      const nextNum = (!isNaN(lastNum) ? lastNum : 0) + 1;
      const invoiceNumber = `${prefix}/${String(nextNum).padStart(2, '0')}`;

      const totals = calcInvoiceTotals([b]);

      await Invoice.create({
        logisticId: b.logisticId || undefined,
        invoiceNumber,
        client: (clientDoc as any)?._id || undefined,
        clientName,
        clientAddress: (clientDoc as any)?.address || b?.consignor?.address || '',
        clientPhone: (clientDoc as any)?.phone || b?.consignor?.phone || '',
        clientGst: (clientDoc as any)?.gstNumber || b?.consignor?.gstNumber || '',
        bookings: [b._id],
        ...totals,
        amountPaid: 0,
        status: 'unpaid',
        invoiceDate: refDate,
        dueDate: endOfMonth,
        isDeleted: false,
      });
    }
  }
}

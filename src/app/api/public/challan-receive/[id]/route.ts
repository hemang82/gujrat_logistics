import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '@/lib/db';
import Challan from '@/models/Challan';
import Booking from '@/models/Booking';
import { syncDeliveredTbbToMonthlyInvoice } from '@/lib/tbbAutoBilling';
import Branch from '@/models/Branch';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import User from '@/models/User';
import LorryHire from '@/models/LorryHire';

function calcBookingPackages(b: any): number {
  if (Array.isArray(b?.items) && b.items.length > 0) {
    return b.items.reduce((sum: number, item: any) => sum + (Number(item?.packages) || 0), 0);
  }
  return Number(b?.material?.quantity) || Number(b?.packages) || Number(b?.totalPackages) || 0;
}

function calcBookingWeight(b: any): number {
  if (Array.isArray(b?.items) && b.items.length > 0) {
    return b.items.reduce((sum: number, item: any) => sum + (Number(item?.weight) || 0), 0);
  }
  return Number(b?.material?.weight) || Number(b?.weight) || Number(b?.actualWeight) || 0;
}

function buildBookingDescription(b: any): string {
  if (Array.isArray(b?.items) && b.items.length > 0) {
    const parts = b.items
      .map((item: any) => {
        const pkg = item?.packaging ? String(item.packaging).trim() : '';
        const desc = item?.description ? String(item.description).trim() : '';
        if (pkg && desc) return `${pkg} - ${desc}`;
        return desc || pkg;
      })
      .filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
  }
  if (b?.material?.itemName) {
    return b.material.packagingType
      ? `${b.material.packagingType} - ${b.material.itemName}`
      : String(b.material.itemName);
  }
  return 'General Cargo';
}

// Public LR details for physical verification ONLY (no freight/amount/prices)
function buildSafeLrList(bookingsList: any[]) {
  return bookingsList.map((b: any) => ({
    _id: String(b._id),
    lrNumber: b.lrNumber || '-',
    consignorName: b.consignor?.name || 'N/A',
    consigneeName: b.consignee?.name || 'N/A',
    packages: calcBookingPackages(b),
    weight: calcBookingWeight(b),
    description: buildBookingDescription(b),
    deliveryType: b.deliveryType || 'Godown Delivery',
    pvtMarka: b.pvtMarka || '',
    station: b.destinationBranch?.name || b.destinationBranch?.code || '',
  }));
}

function buildSafeChallanSummary(challan: any, lorryHire?: any) {
  const branchCode = challan.branch?.code || '';
  const displayChallanNo = branchCode
    ? `${branchCode}-${challan.challanNumber}`
    : String(challan.challanNumber || '');

  const bookingsList = Array.isArray(challan.bookings) ? challan.bookings : [];
  const totalPackages = bookingsList.reduce((sum: number, b: any) => sum + calcBookingPackages(b), 0);
  const totalWeight = bookingsList.reduce((sum: number, b: any) => sum + calcBookingWeight(b), 0);

  const branchAddress = [
    challan.branch?.address,
    challan.branch?.city,
    challan.branch?.state,
  ]
    .filter(Boolean)
    .join(', ');

  return {
    _id: String(challan._id),
    challanNumber: challan.challanNumber,
    displayChallanNo,
    challanDate: challan.challanDate,
    status: challan.status,
    isAlreadyReceived: challan.status === 'delivered',
    isPendingLorryHire: challan.status === 'pending',
    isCancelled: Boolean(challan.isDeleted),
    inTransitAt: challan.inTransitAt || lorryHire?.createdAt || null,
    lorryHireVoucherNo: lorryHire?.voucherNo || null,
    fromBranch: challan.branch?.name || challan.branch?.code || 'Origin Branch',
    toBranch: challan.memoDestinationBranch?.name || challan.memoDestinationBranch?.code || 'Destination Branch',
    vehicleNumber: challan.truckNo?.vehicleNumber || '-',
    driverName: challan.driverName?.name || '-',
    driverPhone: challan.driverName?.phone || '',
    companyName: challan.logisticId?.name || 'Transport Memo',
    companyLogo: challan.logisticId?.companyLogo || '',
    companyAddress: branchAddress || challan.logisticId?.address || '',
    companyPhone: challan.branch?.phone || challan.logisticId?.phone || '',
    companyGstin: challan.logisticId?.gstin || '',
    lrCount: bookingsList.length,
    totalPackages,
    totalWeight,
    receiveMethod: challan.receiveMethod || null,
    receivedAt: challan.receivedAt || null,
    receivedByName: challan.receivedByName || null,
    receiveLocation: challan.receiveLocation || null,
  };
}

async function fetchPopulatedChallan(id: string) {
  return Challan.findById(id)
    .populate('branch', 'name code address city state phone')
    .populate('memoDestinationBranch', 'name code')
    .populate('truckNo', 'vehicleNumber')
    .populate('driverName', 'name phone')
    .populate('logisticId', 'name companyLogo gstin phone address')
    .populate({
      path: 'bookings',
      select: 'lrNumber items material deliveryType pvtMarka packages totalPackages weight actualWeight consignor consignee destinationBranch',
      populate: { path: 'destinationBranch', select: 'name code' },
    })
    .lean();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid Challan QR link' }, { status: 400 });
    }

    await connectToDatabase();
    if (!Branch || !Vehicle || !Driver || !User || !Booking) console.warn('Models not loaded');

    const challan = await fetchPopulatedChallan(id);
    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }

    const lorryHire = await LorryHire.findOne({ challans: challan._id, isDeleted: false })
      .select('createdAt voucherNo')
      .lean();

    return NextResponse.json({ challan: buildSafeChallanSummary(challan, lorryHire) });
  } catch (error) {
    console.error('Error loading public challan:', error);
    return NextResponse.json({ error: 'Failed to load challan details' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid Challan QR link' }, { status: 400 });
    }

    await connectToDatabase();
    if (!Branch || !Vehicle || !Driver || !User || !Booking) console.warn('Models not loaded');

    const body = await request.json();
    const action = body?.action === 'verify' ? 'verify' : 'confirm';
    const pin = String(body?.pin || '').trim();
    const receivedByName = String(body?.receivedByName || '').trim();
    const lat = body?.lat;
    const lng = body?.lng;
    const accuracy = body?.accuracy;

    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json({ error: 'Please enter a valid 4-digit PIN' }, { status: 400 });
    }

    const challan = await Challan.findById(id);
    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }

    if (challan.isDeleted) {
      return NextResponse.json({ error: 'This Challan has been deleted/cancelled' }, { status: 400 });
    }

    const lorryHire = await LorryHire.findOne({ challans: challan._id, isDeleted: false })
      .select('createdAt voucherNo')
      .lean();

    if (challan.status === 'delivered') {
      const populated = await fetchPopulatedChallan(id);
      return NextResponse.json(
        { error: 'This Memo is already marked as received', challan: buildSafeChallanSummary(populated, lorryHire) },
        { status: 409 }
      );
    }

    if (challan.status !== 'in_transit') {
      const populated = await fetchPopulatedChallan(id);
      return NextResponse.json(
        {
          error: 'Lorry Hire is pending. QR Scan is only allowed after Lorry Hire is created (In Transit).',
          challan: buildSafeChallanSummary(populated, lorryHire),
        },
        { status: 400 }
      );
    }

    const company = challan.logisticId
      ? ((await User.findById(challan.logisticId).select('receivingPin').lean()) as any)
      : null;
    const expectedPin =
      company?.receivingPin && /^\d{4}$/.test(company.receivingPin) ? company.receivingPin : '1234';

    if (pin !== expectedPin) {
      return NextResponse.json({ error: 'Incorrect 4-digit Receiving PIN' }, { status: 401 });
    }

    // Step 1: Verify PIN only & return LR details (without prices) for physical verification
    if (action === 'verify') {
      const populated = await fetchPopulatedChallan(id);
      const lrs = buildSafeLrList(Array.isArray((populated as any)?.bookings) ? (populated as any).bookings : []);
      return NextResponse.json({
        verified: true,
        challan: buildSafeChallanSummary(populated, lorryHire),
        lrs,
      });
    }

    // Step 2: Confirm Receipt & Mark Delivered
    challan.status = 'delivered';
    challan.receiveMethod = 'qr';
    challan.receivedAt = new Date();
    challan.receivedByName = receivedByName || 'QR Scan';

    if (
      typeof lat === 'number' &&
      typeof lng === 'number' &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)
    ) {
      challan.receiveLocation = {
        lat,
        lng,
        ...(typeof accuracy === 'number' && Number.isFinite(accuracy) ? { accuracy } : {}),
        capturedAt: new Date(),
      };
    }

    await challan.save();

    if (challan.bookings && challan.bookings.length > 0) {
      await Booking.updateMany(
        { _id: { $in: challan.bookings } },
        {
          $set: { status: 'delivered' },
          $push: {
            trackingHistory: {
              status: 'Delivered',
              timestamp: new Date(),
              remarks: `Memo ${challan.challanNumber} received & delivered via QR Scan`,
            },
          },
        }
      );
      await syncDeliveredTbbToMonthlyInvoice(challan.bookings);
    }

    const updated = await fetchPopulatedChallan(id);

    return NextResponse.json({
      message: 'Memo received successfully',
      challan: buildSafeChallanSummary(updated, lorryHire),
    });
  } catch (error) {
    console.error('Error confirming QR challan receive:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

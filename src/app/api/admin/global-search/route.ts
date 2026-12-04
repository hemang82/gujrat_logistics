import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import Challan from '@/models/Challan';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import { getLogisticQuery } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const rawQ = (searchParams.get('q') || '').trim();
    if (!rawQ) {
      return NextResponse.json({ bookings: [], challans: [] });
    }

    await connectToDatabase();

    const logisticFilter = await getLogisticQuery(req);
    const userRole = (session.user as any)?.role;
    const userBranchStr = (session.user as any)?.branch || (session.user as any)?.bookingBranch;

    let branchObj: any = null;
    if ((userRole === 'branch' || userRole === 'branch_user') && userBranchStr) {
      branchObj =
        typeof userBranchStr === 'string' && /^[0-9a-fA-F]{24}$/.test(userBranchStr)
          ? new mongoose.Types.ObjectId(userBranchStr)
          : userBranchStr;
    }

    const cleanLR = rawQ.replace(/^lr-/i, '');
    const cleanChallan = rawQ.replace(/^[a-zA-Z]+-/, '');
    const regex = new RegExp(rawQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const cleanLRRegex = new RegExp(cleanLR.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const cleanChallanRegex = new RegExp(cleanChallan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const bookingSearchOr: any[] = [
      { lrNumber: cleanLRRegex },
      { 'consignor.name': regex },
      { 'consignee.name': regex },
      { 'consignee.phone': regex },
    ];
    if (!isNaN(Number(cleanLR)) && cleanLR !== '') {
      bookingSearchOr.push({ lrNumber: Number(cleanLR) });
    }

    const bookingQuery: any = {
      isDeleted: { $ne: true },
      ...logisticFilter,
      ...(branchObj
        ? {
            $and: [
              { $or: [{ bookingBranch: branchObj }, { branch: branchObj }] },
              { $or: bookingSearchOr },
            ],
          }
        : { $or: bookingSearchOr }),
    };

    // Match vehicles/drivers in parallel for Challan search
    const [matchingVehicles, matchingDrivers] = await Promise.all([
      Vehicle.find({ ...logisticFilter, vehicleNumber: regex }, '_id').limit(10).lean(),
      Driver.find({ ...logisticFilter, name: regex }, '_id').limit(10).lean(),
    ]);

    const challanSearchOr: any[] = [{ challanNumber: regex }];
    if (cleanChallan && cleanChallan !== rawQ) {
      challanSearchOr.push({ challanNumber: cleanChallanRegex });
    }
    if (matchingVehicles.length > 0) {
      challanSearchOr.push({ truckNo: { $in: matchingVehicles.map((v) => v._id) } });
    }
    if (matchingDrivers.length > 0) {
      challanSearchOr.push({ driverName: { $in: matchingDrivers.map((d) => d._id) } });
    }

    const challanQuery: any = {
      isDeleted: { $ne: true },
      ...logisticFilter,
      ...(branchObj ? { branch: branchObj } : {}),
      $or: challanSearchOr,
    };

    const [bookings, challans] = await Promise.all([
      Booking.find(bookingQuery)
        .select('lrNumber status bookingDate paymentCondition consignor.name consignee.name charges.totalAmount bookingBranch destinationBranch')
        .populate('bookingBranch', 'name code')
        .populate('destinationBranch', 'name code')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Challan.find(challanQuery)
        .select('challanNumber bookingCrossing status challanDate branch truckNo driverName memoDestinationBranch')
        .populate('branch', 'name code')
        .populate('truckNo', 'vehicleNumber')
        .populate('driverName', 'name')
        .populate('memoDestinationBranch', 'name code')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    return NextResponse.json({ bookings, challans });
  } catch (error: any) {
    console.error('Global search error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

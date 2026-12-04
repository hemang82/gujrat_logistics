import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import Branch from '@/models/Branch';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    
    // Explicitly reference Branch to prevent Webpack tree shaking
    if (!Branch) console.warn('Branch model not loaded');

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    // We want Bookings that are Delivered AND 'to_pay' AND isPaid === false
    const query: any = { 
      isDeleted: { $ne: true }, 
      status: 'delivered',
      paymentCondition: 'to_pay',
      isPaid: { $ne: true }
    };
    const userRole = (session.user as any).role;
    if (userRole === 'logistic') {
      query.logisticId = (session.user as any).id;
    } else if ((session.user as any).logisticId) {
      query.logisticId = (session.user as any).logisticId;
      // Branch isolation: branch users only collect cash for LRs destined for their own branch
      if ((userRole === 'branch' || userRole === 'branch_user') && (session.user as any).branch) {
        query.destinationBranch = (session.user as any).branch;
      }
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { lrNumber: searchRegex },
        { 'consignor.name': searchRegex },
        { 'consignee.name': searchRegex }
      ];
    }

    const [totalCount, bookings] = await Promise.all([
      Booking.countDocuments(query),
      Booking.find(query)
        .sort({ deliveryDate: -1 })
        .skip(skip)
        .limit(limit)
        .populate('destinationBranch', 'name code')
        .lean(),
    ]);
    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({ bookings, totalPages, totalCount, currentPage: page });
  } catch (error: any) {
    console.error('Error fetching cash collections:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

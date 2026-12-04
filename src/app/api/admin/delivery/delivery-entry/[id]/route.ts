import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import Branch from '@/models/Branch';
import { addCashTransaction } from '@/lib/ledgerUtils';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    
    // Explicitly reference Branch
    if (!Branch) console.warn('Branch model not loaded');
    
    const body = await request.json();
    
    if (body.action !== 'deliver' && body.action !== 'deliver_and_collect') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    if (booking.status !== 'out_for_delivery') {
      return NextResponse.json({ error: 'Only ready-to-deliver LRs can be delivered' }, { status: 400 });
    }

    const shouldCollectCash = body.action === 'deliver_and_collect' && booking.paymentCondition === 'to_pay';

    booking.status = 'delivered';
    booking.deliveryDate = new Date();
    if (shouldCollectCash) {
      booking.isPaid = true;
    }
    
    booking.trackingHistory.push({
      status: 'Delivered',
      timestamp: new Date(),
      remarks: 'Goods delivered to consignee'
    });

    if (shouldCollectCash) {
      booking.trackingHistory.push({
        status: 'Cash Collected',
        timestamp: new Date(),
        remarks: `Collected ₹${booking.charges?.totalAmount || 0} on delivery`
      });
    }

    await booking.save();

    if (shouldCollectCash && booking.charges?.totalAmount && booking.charges.totalAmount > 0) {
      const destBranch = booking.destinationBranch || (session.user as any).branch;
      if (destBranch) {
        await addCashTransaction({
          branchId: destBranch.toString(),
          type: 'credit',
          amount: booking.charges.totalAmount,
          referenceType: 'CashCollection',
          referenceId: booking._id.toString(),
          description: `Cash Collected on Delivery for LR: ${booking.lrNumber}`,
          createdBy: (session.user as any).id
        });
      }
    }

    return NextResponse.json({
      message: shouldCollectCash
        ? 'LR delivered & cash collected successfully'
        : 'LR delivered successfully',
      booking,
    });
  } catch (error: any) {
    console.error('Error delivering LR:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

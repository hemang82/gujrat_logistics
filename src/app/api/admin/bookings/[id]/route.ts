import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import { syncDeliveredTbbToMonthlyInvoice } from '@/lib/tbbAutoBilling';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import Branch from '@/models/Branch';
import User from '@/models/User';
import Client from '@/models/Client';
import Challan from '@/models/Challan';
import { resolveBranchId } from '@/lib/resolveBranch';
import { getLogisticQuery, getLogisticIdForCreate } from '@/lib/apiAuth';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // In Next.js 15, params is a Promise, so we must await it.
    // However, for compatibility with both 14 and 15, we can await it.
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const body = await request.json();
    const { status } = body;

    if (!status || !['pending', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    await connectToDatabase();

    const booking = await Booking.findOne({ _id: id, ...(await getLogisticQuery()) });
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found or unauthorized' }, { status: 404 });
    }

    booking.status = status;
    booking.trackingHistory.push({
      status,
      timestamp: new Date(),
      remarks: `Status updated to ${status}`
    });
    await booking.save();

    // Sync statuses
    if (status === 'delivered' || status === 'cancelled') {
      if (booking.vehicle) await Vehicle.findByIdAndUpdate(booking.vehicle, { status: 'available' });
      if (booking.driver) await Driver.findByIdAndUpdate(booking.driver, { status: 'available' });
      if (status === 'delivered') {
        await syncDeliveredTbbToMonthlyInvoice([booking._id]);
      }
    } else if (status === 'in_transit' || status === 'out_for_delivery') {
      if (booking.vehicle) await Vehicle.findByIdAndUpdate(booking.vehicle, { status: 'on-trip' });
      if (booking.driver) await Driver.findByIdAndUpdate(booking.driver, { status: 'on-trip' });
    }

    revalidatePath('/admin/bookings');
    return NextResponse.json({ success: true, booking });
  } catch (error: any) {
    console.error('Error updating booking status:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const resolvedParams = await params;
    const { id } = resolvedParams;

    await connectToDatabase();
    Booking.init();
    Branch.init();

    const booking = await Booking.findOne({ _id: id, ...(await getLogisticQuery()) })
      .populate('branch', 'code name')
      .populate('bookingBranch', 'code name')
      .populate('destinationBranch', 'code name')
      .lean();
    if (!booking) return NextResponse.json({ error: 'Booking not found or unauthorized' }, { status: 404 });

    const activeChallan = await Challan.findOne({
      bookings: booking._id,
      isDeleted: false
    }).select('challanNumber').lean();

    return NextResponse.json({
      ...booking,
      loadedOnChallan: activeChallan ? (activeChallan as any).challanNumber : null
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userRole = (session.user as any).role;
    const isBranchUser = userRole === 'branch' || userRole === 'branch_user';

    const resolvedParams = await params;
    const { id } = resolvedParams;

    const payload = await request.json();
    await connectToDatabase();

    // Do not allow status to be updated via PUT, use PATCH for that.
    // Ensure we don't accidentally wipe it out if it's not in the payload
    if (payload.status) delete payload.status;
    if (payload.vehicle === "") delete payload.vehicle;
    if (payload.driver === "") delete payload.driver;
    if (payload.branch === "") delete payload.branch;
    if (payload.bookingBranch === "") delete payload.bookingBranch;
    if (payload.destinationBranch === "") delete payload.destinationBranch;

    if (payload.branch) payload.branch = await resolveBranchId(payload.branch);
    if (payload.bookingBranch) payload.bookingBranch = await resolveBranchId(payload.bookingBranch);
    if (payload.destinationBranch) payload.destinationBranch = await resolveBranchId(payload.destinationBranch);

    const existingBooking = await Booking.findOne({ _id: id, ...(await getLogisticQuery()) });
    if (!existingBooking) {
      return NextResponse.json({ error: 'Booking not found or unauthorized' }, { status: 404 });
    }

    if (isBranchUser) {
      const userDoc = await User.findById((session.user as any).id).select('permissions').lean();
      if (userDoc && userDoc.permissions?.bookings?.canEdit === false) {
        return NextResponse.json({ error: 'Permission denied: You do not have permission to edit LRs.' }, { status: 403 });
      }
    }

    // Check if LR is already loaded on an active Challan
    const activeChallan = await Challan.findOne({
      bookings: existingBooking._id,
      isDeleted: false
    }).select('challanNumber').lean();

    if (activeChallan) {
      return NextResponse.json({ 
        error: `Cannot edit LR-${existingBooking.lrNumber}: It is already loaded on Challan No: ${(activeChallan as any).challanNumber}. Please remove it from the Challan first.` 
      }, { status: 400 });
    }

    if (payload.lrNumber && payload.lrNumber !== existingBooking.lrNumber) {
      if (existingBooking.bookingType === 'manual' || payload.bookingType === 'manual') {
        // Validate manual GR No uniqueness
        const duplicate = await Booking.findOne({ lrNumber: payload.lrNumber, _id: { $ne: id } });
        if (duplicate) {
          return NextResponse.json({ error: `GR Number "${payload.lrNumber}" already exists` }, { status: 400 });
        }
      } else {
        // Protect auto-generated LR Number from being changed
        delete payload.lrNumber;
      }
    }

    // Map aggregated items to material field for backwards compatibility
    if (payload.items && payload.items.length > 0) {
      const firstItem = payload.items[0];
      const totalQuantity = payload.items.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0);
      const totalWeight = payload.items.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0);
      const allItemDescriptions = payload.items.map((item: any) => item.description).filter(Boolean).join(', ');
      
      payload.material = {
        itemName: allItemDescriptions || firstItem.description || 'Goods',
        quantity: totalQuantity || 1,
        weight: totalWeight || 0,
        chargedWeight: totalWeight || 0,
        packagingType: firstItem.packaging || 'Pkg'
      };
    }

    if (!payload.pickupLocation && payload.bookingBranch) {
      payload.pickupLocation = payload.bookingBranch;
    }
    if (!payload.deliveryLocation && payload.destinationBranch) {
      payload.deliveryLocation = payload.destinationBranch;
    }

    const oldBooking = await Booking.findById(id);
    if (!oldBooking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      { _id: id, ...(await getLogisticQuery()) },
      { $set: payload },
      { new: true, runValidators: true }
    );

    // Auto-save Consignor and Consignee as Clients
    const logisticId = await getLogisticIdForCreate();
    const handleClientAutoSave = async (clientData: any) => {
      if (!clientData || !clientData.name || clientData.name.trim() === '') return;
      try {
        const existingClient = await Client.findOne({ 
          name: { $regex: new RegExp(`^${clientData.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
          logisticId 
        });
        if (!existingClient) {
          await Client.create({
            name: clientData.name.trim(),
            phone: clientData.phone || '',
            address: clientData.address || '',
            gstin: clientData.gstNumber || '',
            logisticId,
            createdBy: session?.user?.id
          });
        }
      } catch (e) {
        console.error('Error auto-saving client:', e);
      }
    };

    if (payload.consignor) await handleClientAutoSave(payload.consignor);
    if (payload.consignee) await handleClientAutoSave(payload.consignee);

    // If active trip, sync vehicle/driver changes
    if (oldBooking.status !== 'delivered' && oldBooking.status !== 'cancelled') {
      if (payload.vehicle && oldBooking.vehicle?.toString() !== payload.vehicle) {
        if (oldBooking.vehicle) await Vehicle.findByIdAndUpdate(oldBooking.vehicle, { status: 'available' });
        await Vehicle.findByIdAndUpdate(payload.vehicle, { status: 'on-trip' });
      }
      if (payload.driver && oldBooking.driver?.toString() !== payload.driver) {
        if (oldBooking.driver) await Driver.findByIdAndUpdate(oldBooking.driver, { status: 'available' });
        await Driver.findByIdAndUpdate(payload.driver, { status: 'on-trip' });
      }
    }

    revalidatePath('/admin/bookings');
    return NextResponse.json({ success: true, booking: updatedBooking });
  } catch (error: any) {
    console.error('Error updating booking:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userRole = (session.user as any).role;
    const isBranchUser = userRole === 'branch' || userRole === 'branch_user';

    const resolvedParams = await params;
    const { id } = resolvedParams;

    await connectToDatabase();
    const booking = await Booking.findOne({ _id: id, ...(await getLogisticQuery()) });
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found or unauthorized' }, { status: 404 });
    }

    if (isBranchUser) {
      const userDoc = await User.findById((session.user as any).id).select('permissions').lean();
      if (!userDoc || !userDoc.permissions?.bookings?.canDelete) {
        return NextResponse.json({ error: 'Permission denied: You do not have permission to delete LRs.' }, { status: 403 });
      }
    }

    // Check if LR is already loaded on an active Challan
    const activeChallan = await Challan.findOne({
      bookings: booking._id,
      isDeleted: false
    }).select('challanNumber').lean();

    if (activeChallan) {
      return NextResponse.json({ 
        error: `Cannot delete LR-${booking.lrNumber}: It is already loaded on Challan No: ${(activeChallan as any).challanNumber}. Please remove it from the Challan first.` 
      }, { status: 400 });
    }

    const deletedBooking = await Booking.findOneAndUpdate({ _id: id, ...(await getLogisticQuery()) }, { 
      isDeleted: true,
      lrNumber: `${booking.lrNumber}_deleted_${Date.now()}`
    }, { new: true });
    
    if (!deletedBooking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    revalidatePath('/admin/bookings');
    return NextResponse.json({ success: true, message: 'Booking deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting booking:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

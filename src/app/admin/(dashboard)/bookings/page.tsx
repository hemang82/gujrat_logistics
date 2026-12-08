import { getServerSession } from 'next-auth';
import { headers } from 'next/headers';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Search, FileText, Download, Calendar as CalendarIcon, ChevronRight, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';

import Link from 'next/link';
import BookingsFilter from '@/components/admin/BookingsFilter';
import Pagination from '@/components/admin/Pagination';
import ListActions from '@/components/admin/ListActions';
import BookingStatusDropdown from '@/components/admin/BookingStatusDropdown';
import ExportBookings from '@/components/admin/ExportBookings';
import Branch from '@/models/Branch';
import User from '@/models/User';
import Challan from '@/models/Challan';
import { formatDate } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/currencyUtils';

export const dynamic = 'force-dynamic';

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ search?: string, date?: string, page?: string, limit?: string, destBranch?: string, branch?: string }> }) {
  const session = await getServerSession(authOptions);
  await connectToDatabase();
  const role = (session?.user as any)?.role;
  const logisticName = (session?.user as any)?.logisticName || 'Trust Logistic';
  
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const protocol = process.env.NODE_ENV === 'development' ? 'http' : 'https';
  const appUrl = `${protocol}://${host}`;

  const resolvedParams = await searchParams;
  const search = resolvedParams?.search || '';
  const dateStr = resolvedParams?.date || '';
  const filterBranch = resolvedParams?.branch || '';
  const page = parseInt(resolvedParams?.page || '1', 10);
  const limit = parseInt(resolvedParams?.limit || '15', 10);

  // Fetch branches for filter (scoped to the logistic company)
  const branchQuery: any = { isDeleted: { $ne: true } };
  const userLogisticId = role === 'logistic' ? (session?.user as any)?.id : (session?.user as any)?.logisticId;
  if (userLogisticId) {
    branchQuery.logisticId = userLogisticId;
  }

  // Build query
  const query: any = { isDeleted: { $ne: true } };

  if (session && (session.user as any).role === 'logistic') {
    query.logisticId = (session.user as any).id;
  } else if (session && (session.user as any).logisticId) {
    query.logisticId = (session.user as any).logisticId;
  }

  if (session && ((session.user as any).role === 'branch_user' || (session.user as any).role === 'branch')) {
    const userBranchStr = (session.user as any).branch || (session.user as any).bookingBranch;
    if (userBranchStr) {
      let userBranchObj = userBranchStr;
      try {
        if (typeof userBranchStr === 'string' && /^[0-9a-fA-F]{24}$/.test(userBranchStr)) {
          const mongoose = require('mongoose');
          userBranchObj = new mongoose.Types.ObjectId(userBranchStr);
        }
      } catch (e) { }

      // Branch user should see bookings where they are the origin
      query.$or = [
        { bookingBranch: userBranchObj },
        { branch: userBranchObj }
      ];
    }
  }

  if (search) {
    const searchOr = [
      { lrNumber: { $regex: search, $options: 'i' } },
      { 'consignor.name': { $regex: search, $options: 'i' } },
      { 'consignee.name': { $regex: search, $options: 'i' } },
      { deliveryLocation: { $regex: search, $options: 'i' } }
    ];

    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchOr }];
      delete query.$or;
    } else {
      query.$or = searchOr;
    }
  }

  if (dateStr) {
    const startOfDay = new Date(dateStr);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateStr);
    endOfDay.setHours(23, 59, 59, 999);
    query.bookingDate = { $gte: startOfDay, $lte: endOfDay };
  }

  if (filterBranch) {
    // Branch filter applied from the Logistic panel
    query.$or = (query.$or || []).concat([
      { branch: filterBranch },
      { bookingBranch: filterBranch }
    ]);
  }

  const skip = (page - 1) * limit;

  let branches: any[] = [];
  let bookings: any[] = [];
  let totalBookings = 0;
  let totalPages = 0;

  const isLogisticAdmin = role === 'logistic' || role === 'superadmin';

  let canViewBooking = true;
  let canAddBooking = true;
  let canEditBooking = true;
  let canDeleteBooking = true;
  const assignedBookingIds = new Set<string>();

  if (isLogisticAdmin && !filterBranch) {
    const branchesDoc = await Branch.find(branchQuery).select('_id name code').lean();
    branches = branchesDoc.map((b: any) => ({ ...b, _id: b._id.toString() }));
    bookings = [];
    totalBookings = 0;
    totalPages = 0;
  } else {
    // Fetch branches, paginated bookings, total count, and user permissions concurrently with Promise.all
    const [branchesDoc, bookingsResult, totalCount, userDoc] = await Promise.all([
      Branch.find(branchQuery).select('_id name code').lean(),
      Booking.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('destinationBranch', 'name')
        .populate('bookingBranch', 'name')
        .lean(),
      Booking.countDocuments(query),
      session && (role === 'branch_user' || role === 'branch')
        ? User.findById((session.user as any).id).select('permissions').lean()
        : Promise.resolve(null)
    ]);

    branches = branchesDoc.map((b: any) => ({ ...b, _id: b._id.toString() }));
    bookings = bookingsResult;
    totalBookings = totalCount;
    totalPages = Math.ceil(totalBookings / limit);

    // Find which of these bookings are loaded on active Challans
    const bookingIds = bookings.map((b: any) => b._id);
    const activeChallans = await Challan.find({
      bookings: { $in: bookingIds },
      isDeleted: false
    }).select('bookings challanNumber').lean();

    activeChallans.forEach((c: any) => {
      (c.bookings || []).forEach((bId: any) => {
        assignedBookingIds.add(bId.toString());
      });
    });

    // Process permissions for branch users
    if (userDoc && (userDoc as any).permissions?.bookings) {
      canViewBooking = (userDoc as any).permissions.bookings.canView !== false;
      canAddBooking = (userDoc as any).permissions.bookings.canAdd !== false;
      canEditBooking = (userDoc as any).permissions.bookings.canEdit !== false;
      canDeleteBooking = (userDoc as any).permissions.bookings.canDelete === true;
    } else if (session && (role === 'branch_user' || role === 'branch')) {
      canViewBooking = true;
      canAddBooking = true;
      canEditBooking = true;
      canDeleteBooking = false; // default for older users
    }
  }

  if (!canViewBooking) {
    return (
      <div className="p-8 mt-10 max-w-md mx-auto bg-red-50 border border-red-200 rounded-xl text-center shadow-sm">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-red-700">Access Denied</h2>
        <p className="text-sm text-red-600 mt-1">You do not have permission to view Bookings. Please contact your Logistic Admin.</p>
      </div>
    );
  }

  const canCreate = !isLogisticAdmin && canAddBooking;

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight truncate">Bookings & LR</h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Manage Lorry Receipts &amp; track parcels</p>
          </div>
          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <ExportBookings search={search} date={dateStr} branch={filterBranch} />

            {canCreate && (
              <>
                <Link href="/admin/bookings/new">
                  <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center justify-center gap-1.5 transition-all">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create LR</span>
                  </Button>
                </Link>
                <Link href="/admin/bookings/new?type=manual">
                  <Button variant="outline" className="bg-brand-primary/5 hover:bg-brand-primary/10 text-brand-primary border border-brand-primary/20 h-9 px-3 rounded-lg text-xs font-semibold shadow-none flex items-center justify-center gap-1 transition-all">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Manual</span>
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Line 2: Slim Filter Strip (No redundant 'Recent Bookings' title) */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
            <span className="text-xs font-medium text-slate-500 hidden lg:inline-block">
              Showing <span className="font-semibold text-slate-700">{bookings.length}</span> of <span className="font-semibold text-slate-700">{totalBookings}</span> LRs
            </span>
            <BookingsFilter branches={branches} />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          {/* Desktop View: High-Density Balanced Table */}
          <div className="overflow-x-auto hidden md:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2 px-2 xl:px-3 w-10 text-center">Sr.</th>
                  <th className="py-2 px-1.5 xl:px-2 w-20 xl:w-24">LR Number</th>
                  <th className="py-2 px-1.5 xl:px-2 w-20 xl:w-24">Date</th>
                  <th className="py-2 px-2 xl:px-3">Consignor (Sender)</th>
                  <th className="py-2 px-2 xl:px-3">Consignee (Receiver)</th>
                  <th className="py-2 px-2 w-28 xl:w-36">Route</th>
                  <th className="py-2 px-1.5 xl:px-2 w-20 xl:w-24 text-right">Amount</th>
                  <th className="py-2 px-2 xl:px-3 text-left w-32 xl:w-36">Actions</th>
                  <th className="py-2 px-1.5 w-28 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center">
                        <FileText className="w-12 h-12 text-slate-300 mb-3" />
                        {isLogisticAdmin && !filterBranch ? (
                          <p className="font-medium">Please select a Booking Branch to view LRs.</p>
                        ) : (
                          <p className="font-medium">No bookings found. Create a new LR to get started.</p>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  bookings.map((booking: any, index: number) => (
                    <tr key={booking._id.toString()} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                      <td className="py-1.5 px-2 xl:px-3 text-xs text-slate-600 font-medium text-center tabular-nums">
                        {(page - 1) * limit + index + 1}
                      </td>
                      <td className="py-1.5 px-1.5 xl:px-2 w-20 xl:w-24">
                        <Link 
                          href={`/admin/bookings/${booking._id}`}
                          className="font-semibold text-brand-primary hover:text-emerald-800 hover:underline inline-block"
                          title="View LR Details"
                        >
                          LR-{booking.lrNumber}
                        </Link>
                      </td>
                      <td className="py-1.5 px-1.5 xl:px-2 w-20 xl:w-24 text-slate-700 font-medium tabular-nums">
                        {formatDate(booking.bookingDate)}
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 font-medium text-slate-900 max-w-[130px] xl:max-w-[180px] truncate" title={booking.consignor?.name}>
                        {booking.consignor?.name || <span className="text-slate-400 font-normal">N/A</span>}
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 font-medium text-slate-800 max-w-[130px] xl:max-w-[180px] truncate" title={booking.consignee?.name}>
                        {booking.consignee?.name || <span className="text-slate-400 font-normal">N/A</span>}
                      </td>
                      <td className="py-1.5 px-2 text-slate-700 font-medium capitalize w-28 xl:w-36 max-w-[112px] xl:max-w-[144px] truncate">
                        {booking.bookingBranch?.name || booking.branch?.name || <span className="text-slate-400 font-normal">N/A</span>}
                        <span className="mx-1 text-slate-400">➔</span>
                        {booking.destinationBranch?.name || booking.deliveryLocation || <span className="text-slate-400 font-normal">N/A</span>}
                      </td>
                      <td className="py-1.5 px-1.5 xl:px-2 w-20 xl:w-24 text-[13px] font-semibold text-slate-900 text-right tabular-nums">
                        {formatCurrency(booking.charges?.totalAmount)}
                      </td>
                      <td className="py-1.5 px-2 xl:px-3 text-left w-32 xl:w-36">
                        <div className="flex justify-start gap-1.5">
                          <ListActions
                            id={booking._id.toString()}
                            moduleName="bookings"
                            viewUrl={`/admin/bookings/${booking._id}`}
                            editUrl={`/admin/bookings/${booking._id}/edit`}
                            duplicateUrl={canAddBooking ? `/admin/bookings/new?duplicateId=${booking._id}` : undefined}
                            duplicateTitle="Repeat / Duplicate LR"
                            printUrl={`/admin/bookings/${booking._id}/print?print=true`}
                            hideEdit={!canEditBooking || assignedBookingIds.has(booking._id.toString())}
                            hideDelete={!canDeleteBooking || assignedBookingIds.has(booking._id.toString())}
                          />
                        </div>
                      </td>
                      <td className="py-1.5 px-1.5 w-28">
                        <div className="flex justify-center">
                          <BookingStatusDropdown
                            bookingId={booking._id.toString()}
                            currentStatus={booking.status || 'pending'}
                            disabled={
                              !canEditBooking ||
                              assignedBookingIds.has(booking._id.toString()) ||
                              booking.status === 'delivered' ||
                              booking.status === 'cancelled'
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile View: Compact Premium Cards */}
          <div className="md:hidden flex flex-col gap-3 p-3 bg-gray-50/50">
            {bookings.length === 0 ? (
              <div className="p-8 text-center text-gray-500 bg-white rounded-xl border border-gray-100 shadow-sm">
                <FileText className="w-10 h-10 text-gray-300 mb-3 mx-auto" />
                {isLogisticAdmin && !filterBranch ? (
                  <p className="text-sm font-medium">Please select a Booking Branch to view LRs.</p>
                ) : (
                  <p className="text-sm font-medium">No bookings found.</p>
                )}
              </div>
            ) : (
              bookings.map((booking: any) => (
                <div key={booking._id.toString()} className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm relative overflow-hidden group hover:shadow-md hover:border-brand-primary/20 transition-all flex flex-col">
                  {/* Left accented border indicating status */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1 
                    ${booking.status === 'delivered' ? 'bg-brand-success' :
                      booking.status === 'cancelled' ? 'bg-red-500' :
                        booking.status === 'in_transit' ? 'bg-brand-info' : 'bg-yellow-400'
                    }`}
                  />

                  {/* Header: LR No, Date, Amount */}
                  <div className="flex justify-between items-center mb-3 pl-2">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                      <span className="font-extrabold text-brand-text-primary text-sm tracking-tight">LR-{booking.lrNumber}</span>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <CalendarIcon className="w-3.5 h-3.5" />
                        {formatDate(booking.bookingDate)}
                      </span>
                    </div>
                    <div className="font-semibold text-brand-primary text-xs bg-brand-primary/5 px-2 py-0.5 rounded-md tabular-nums">
                      {formatCurrency(booking.charges?.totalAmount)}
                    </div>
                  </div>

                  {/* Body: Route details (Sender -> Receiver) */}
                  <div className="pl-2 space-y-2 text-xs mb-3 border-t border-gray-50/50 pt-2.5 flex-1">
                    <div className="flex gap-2.5 items-start">
                      <div className="w-2 h-2 rounded-full bg-brand-primary mt-1 ring-[2px] ring-brand-primary/20 shrink-0" />
                      <div>
                        <p className="text-[9px] uppercase font-bold text-gray-400 tracking-wider">From (Consignor)</p>
                        <p className="font-semibold text-gray-800 text-sm mt-0.5">{booking.consignor?.name || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2.5 items-start">
                      <div className="w-2 h-2 rounded-full bg-brand-secondary mt-1 ring-[2px] ring-brand-secondary/20 shrink-0" />
                      <div>
                        <p className="text-[9px] uppercase font-bold text-gray-400 tracking-wider">To (Consignee)</p>
                        <p className="font-semibold text-gray-800 text-sm mt-0.5">{booking.consignee?.name || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-50/50">
                      <span className="text-xs text-gray-500 block mb-1">Route</span>
                      <p className="text-sm text-gray-700">
                        {booking.bookingBranch?.name || booking.branch?.name || 'N/A'} <span className="mx-1 text-gray-400">➔</span> {booking.destinationBranch?.name || booking.deliveryLocation || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Footer: Dropdown & Actions side by side */}
                  <div className="flex justify-between items-center pt-2.5 border-t border-gray-100 pl-2">
                    <div className="w-[140px] shrink-0">
                      <BookingStatusDropdown bookingId={booking._id.toString()} currentStatus={booking.status || 'pending'} />
                    </div>
                    <div className="shrink-0">
                      <ListActions
                        id={booking._id.toString()}
                        moduleName="bookings"
                        viewUrl={`/admin/bookings/${booking._id}`}
                        editUrl={`/admin/bookings/${booking._id}/edit`}
                        printUrl={`/admin/bookings/${booking._id}/print?print=true`}
                        duplicateUrl={canAddBooking ? `/admin/bookings/new?duplicateId=${booking._id}` : undefined}
                        duplicateTitle="Repeat / Duplicate LR"
                        printInNewTab={false}
                        hideEdit={!canEditBooking || assignedBookingIds.has(booking._id.toString())}
                        hideDelete={!canDeleteBooking || assignedBookingIds.has(booking._id.toString())}
                        whatsappPhone={booking.consignor?.phone}
                        whatsappMessage={`Hello ${booking.consignor?.name || 'Customer'},\nYour Booking (LR No: ${booking.lrNumber}) via ${logisticName} is confirmed. Track it here: ${appUrl}/track?lr=${booking.lrNumber}`}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <Pagination totalPages={totalPages} currentPage={page} />
        </CardContent>
      </Card>

    </div>
  );
}

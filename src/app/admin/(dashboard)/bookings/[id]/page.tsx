import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import Challan from '@/models/Challan';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Truck, FileCheck2, Pencil, Copy } from 'lucide-react';
import { getWhatsAppShareLink } from '@/lib/whatsappShare';
import QRCodeDisplay from '@/components/admin/QRCodeDisplay';
import Link from 'next/link';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatCurrency } from '@/lib/currencyUtils';

import PrintButton from '@/components/admin/PrintButton';
import UpdateStatusDialog from '@/components/admin/UpdateStatusDialog';
import { formatDate } from '@/lib/dateUtils';

export default async function BookingDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/admin/login');
  }

  const sessionLogisticName = (session?.user as any)?.logisticName || 'Trust Logistic';

  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const protocol = process.env.NODE_ENV === 'development' ? 'http' : 'https';
  const appUrl = `${protocol}://${host}`;

  await connectToDatabase();
  // Ensure models are registered for populate
  if (!Vehicle || !Driver) console.log('Init models');

  const booking = await Booking.findById(id)
    .populate('branch')
    .populate('bookingBranch')
    .populate('destinationBranch', 'name code')
    .populate('vehicle', 'vehicleNumber vehicleType')
    .populate('driver', 'name phone')
    .populate('logisticId', 'name companyLogo')
    .lean() as any;

  if (!booking) {
    return <div className="p-8 text-center text-red-500">Booking not found.</div>;
  }

  // Find if this booking is assigned to any active Challan
  const loadedChallan = await Challan.findOne({
    bookings: booking._id,
    isDeleted: false
  })
    .populate('truckNo', 'vehicleNumber vehicleType')
    .populate('driverName', 'name phone')
    .populate('memoDestinationBranch', 'name code')
    .lean() as any;

  // Resolved vehicle and driver from Challan or directly from Booking
  const activeTruckNumber = loadedChallan?.truckNo?.vehicleNumber || booking.vehicle?.vehicleNumber || null;
  const activeDriverName = loadedChallan?.driverName?.name || booking.driver?.name || null;
  const activeDriverPhone = loadedChallan?.driverName?.phone || booking.driver?.phone || null;

  const rawLogisticName = booking.logisticId?.name || sessionLogisticName || 'Trust Logistic';
  // Format to Proper Capitalized Title Case (e.g. "Hemang Logistics")
  const logisticName = rawLogisticName
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w+/g, (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
  const companyLogo = booking.logisticId?.companyLogo || (session?.user as any)?.companyLogo || null;

  // Handle dynamic items array or fallback to legacy material model fields
  const itemsList = booking.items && booking.items.length > 0 
    ? booking.items 
    : [{
        packages: booking.material?.quantity || 1,
        packaging: booking.material?.packagingType || 'N/A',
        description: booking.material?.itemName || 'N/A',
        weight: booking.material?.weight || 0,
        nw: 'N',
        rate: booking.material?.weight 
          ? (booking.charges?.freightAmount / booking.material.weight).toFixed(2)
          : '0.00',
        amount: booking.charges?.freightAmount || 0
      }];

  const ewbTags = (booking.ewayBillNo || '')
    .split(',')
    .map((s: string) => s.trim())
    .filter(Boolean);

  return (
    <div className="w-full mx-auto pb-2 print:p-0 print:m-0 print:max-w-none">
      {/* Unified Single Sheet View Details Card */}
      <div
        className="bg-white border border-slate-300/90 shadow-none rounded-xl print:shadow-none print:m-0 print:w-full print:border-none"
        id="print-area"
        style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
      >
        {/* Unified Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-2.5 print:hidden">
          <div className="flex items-center gap-3">
            <Link href="/admin/bookings">
              <Button
                type="button"
                variant="outline"
                className="h-8 w-8 p-0 rounded-lg shrink-0 text-slate-600 hover:text-brand-primary hover:bg-brand-primary/10 transition-colors border border-slate-200 shadow-none"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold text-slate-800 leading-tight">
                  LR-{booking.lrNumber}
                </h1>
                <StatusBadge status={booking.status || 'pending'} />
              </div>
              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                {logisticName} • {formatDate(booking.bookingDate)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {booking.consignor?.phone && booking.consignor.phone !== '0000000000' && booking.consignor.phone.length >= 10 ? (
              <a
                href={getWhatsAppShareLink(
                  booking.consignor?.phone,
                  `Hello ${booking.consignor?.name || 'Customer'},\nYour Booking (LR No: ${booking.lrNumber}) via ${logisticName} is confirmed. Track it here: ${appUrl}/track?lr=${booking.lrNumber}`
                )}
                target="whatsapp_share_tab"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none"
              >
                <Button variant="outline" className="w-full sm:w-auto h-8.5 px-3 rounded-[8px] bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 flex items-center justify-center gap-1.5 text-xs font-semibold shadow-none">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.328-5.109-4.438-5.266-4.641-.156-.203-1.266-1.688-1.266-3.219 0-1.531.797-2.281 1.078-2.594.281-.313.625-.391.828-.391.203 0 .406.016.594.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.422 1.5.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.141.484.219.563.344.078.125.078.719-.172 1.422z" />
                  </svg>
                  Share
                </Button>
              </a>
            ) : null}
            <Link href={`/admin/bookings/new?duplicateId=${id}`} className="flex-1 sm:flex-none">
              <Button variant="outline" className="w-full sm:w-auto h-8.5 px-3 rounded-[8px] bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 flex items-center justify-center gap-1.5 text-xs font-semibold shadow-none">
                <Copy className="w-3.5 h-3.5" />
                Repeat LR
              </Button>
            </Link>
            {!loadedChallan ? (
              <Link href={`/admin/bookings/${id}/edit`} className="flex-1 sm:flex-none">
                <Button variant="outline" className="w-full sm:w-auto h-8.5 px-3 rounded-[8px] bg-white text-slate-700 border-slate-300 hover:bg-slate-50 flex items-center justify-center gap-1.5 text-xs font-semibold shadow-none">
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </Button>
              </Link>
            ) : (
              <div className="flex-1 sm:flex-none" title={`Cannot edit: Loaded on Challan ${loadedChallan.challanNumber}`}>
                <Button variant="outline" disabled className="w-full sm:w-auto h-8.5 px-3 rounded-[8px] bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed flex items-center justify-center gap-1.5 text-xs font-semibold shadow-none">
                  <Pencil className="w-3.5 h-3.5" />
                  Edit (Locked)
                </Button>
              </div>
            )}
            <div className="flex-1 sm:flex-none">
              <UpdateStatusDialog bookingId={id} currentStatus={booking.status || 'pending'} />
            </div>
            <div className="w-full sm:w-auto">
              <Link href={`/admin/bookings/${id}/print?print=true`}>
                <Button className="w-full sm:w-auto h-8.5 px-3.5 rounded-[8px] bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold text-xs shadow-none flex items-center justify-center gap-1.5">
                  <Printer className="w-3.5 h-3.5" /> Print Bilty
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-4 py-3 space-y-3">
          {/* 1. Route & Key Metadata Summary Bar + QR */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/70 border border-slate-200/90 rounded-lg px-3.5 py-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 flex-1">
              <div>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">LR No</p>
                <p className="font-bold text-sm text-brand-primary tabular-nums mt-0.5">LR-{booking.lrNumber}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Branch Code</p>
                <p className="font-semibold text-xs text-slate-800 mt-0.5">{booking.branch?.code || 'ASL'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Booking Date</p>
                <p className="font-semibold text-xs text-slate-800 tabular-nums mt-0.5">{formatDate(booking.bookingDate)}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">From Branch</p>
                <p className="font-semibold text-xs text-slate-800 mt-0.5">{booking.bookingBranch?.name || booking.bookingBranch?.code || 'Aslali'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Destination</p>
                <p className="font-semibold text-xs text-slate-800 mt-0.5">{booking.destinationBranch?.name || booking.destinationBranch?.code || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Rate Type</p>
                <p className="font-semibold text-xs text-emerald-700 capitalize mt-0.5">{booking.rateType?.replace('_', ' ') || 'To Pay'}</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-200 shrink-0">
              <div className="p-1 bg-white border border-slate-200 rounded-lg">
                <QRCodeDisplay value={`${appUrl}/track?lr=${booking.lrNumber}`} size={44} />
              </div>
            </div>
          </div>

          {/* 2. Consignor & Consignee Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-white">
              <div className="flex items-center gap-1.5 pb-1.5 mb-2 border-b border-slate-100">
                <span className="w-1 h-2.5 bg-brand-primary/70 rounded-full inline-block"></span>
                <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                  Consignor (Sender)
                </span>
              </div>
              <p className="font-semibold text-sm text-slate-800">{booking.consignor?.name || 'N/A'}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
                {booking.consignor?.gstNumber && (
                  <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                    GST: {booking.consignor.gstNumber}
                  </span>
                )}
                <span className="tabular-nums font-medium text-slate-600">
                  Phone: {booking.consignor?.phone || 'N/A'}
                </span>
              </div>
            </div>

            <div className="border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-white">
              <div className="flex items-center gap-1.5 pb-1.5 mb-2 border-b border-slate-100">
                <span className="w-1 h-2.5 bg-brand-primary/70 rounded-full inline-block"></span>
                <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                  Consignee (Receiver)
                </span>
              </div>
              <p className="font-semibold text-sm text-slate-800">{booking.consignee?.name || 'N/A'}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600">
                {booking.consignee?.gstNumber && (
                  <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                    GST: {booking.consignee.gstNumber}
                  </span>
                )}
                <span className="tabular-nums font-medium text-slate-600">
                  Phone: {booking.consignee?.phone || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Material & Charges Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
            {/* Material Details Table */}
            <div className="col-span-1 lg:col-span-2 border border-slate-300/90 rounded-lg overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-primary/[0.06] border-b border-brand-primary/20 booking-table-header font-semibold uppercase text-slate-600 tracking-wider">
                  <tr>
                    <th className="py-2 px-3 text-center">Pkgs</th>
                    <th className="py-2 px-3">Packaging</th>
                    <th className="py-2 px-3">Description</th>
                    <th className="py-2 px-3 text-right">Weight</th>
                    <th className="py-2 px-3 text-center">N / W</th>
                    <th className="py-2 px-3 text-right">Rate</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {itemsList.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 text-center font-semibold text-slate-800 tabular-nums">{item.packages}</td>
                      <td className="py-2 px-3 text-slate-600">{item.packaging || 'Pkg'}</td>
                      <td className="py-2 px-3 font-medium text-slate-800">{item.description}</td>
                      <td className="py-2 px-3 text-right text-slate-600 tabular-nums">{item.weight || 0} Kg</td>
                      <td className="py-2 px-3 text-center text-slate-600 font-semibold">{item.nw || 'N'}</td>
                      <td className="py-2 px-3 text-right text-slate-600 tabular-nums">{formatCurrency(item.rate || 0)}</td>
                      <td className="py-2 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(item.amount || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financials Details */}
            <div className="border border-slate-300/90 rounded-lg overflow-hidden bg-white">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">Freight Amount</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.freightAmount || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">PF Charges</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.pf || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">Labour (Hamali)</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.hamali || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">DD Charge</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.ddCharge || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">Local Collection</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.localCollection || 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">Bilty Charge</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.biltyCharge || 10)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-500 font-medium">GST ({booking.charges?.gstRate || 0}%)</td>
                    <td className="py-1.5 px-3 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(booking.charges?.gstAmount || 0)}</td>
                  </tr>
                  <tr className="bg-emerald-50/80 border-t border-emerald-200">
                    <td className="py-2 px-3 font-bold text-emerald-900 text-xs">Total Amount</td>
                    <td className="py-2 px-3 text-right font-bold text-sm text-emerald-800 tabular-nums">{formatCurrency(booking.charges?.totalAmount || 0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Additional Details & E-Way Bills */}
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-slate-50/50">
            <div className="sm:col-span-2">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">Goods Value</span>
              <span className="font-semibold text-xs text-slate-800 tabular-nums">{formatCurrency(booking.value || 0)}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">Del. Type</span>
              <span className="font-semibold text-xs text-slate-800">{booking.deliveryType || 'Godown Delivery'}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">Pvt. Marka</span>
              <span className="font-semibold text-xs text-slate-800">{booking.pvtMarka || 'N/A'}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">Invoice No</span>
              <span className="font-semibold text-xs text-slate-800">{booking.invoiceNo || 'N/A'}</span>
            </div>
            <div className="col-span-2 sm:col-span-4">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-0.5">E-Way Bill No</span>
              {ewbTags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  {ewbTags.map((ewb: string) => (
                    <span
                      key={ewb}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold tabular-nums whitespace-nowrap"
                    >
                      <FileCheck2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                      {ewb}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="font-semibold text-xs text-slate-400">N/A</span>
              )}
            </div>
          </div>

          {/* 5. Dispatch & Transit Information */}
          <div className="border border-brand-primary/20 bg-brand-primary/[0.03] rounded-lg px-3.5 py-2.5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-brand-primary/10 pb-2 mb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-md bg-brand-primary/10 text-brand-primary">
                  <Truck className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-semibold text-slate-800">Dispatch & Transit Information</span>
              </div>
              {loadedChallan ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  Loaded on Challan: <span className="font-bold">CH-{loadedChallan.challanNumber}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  Pending Challan Dispatch
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-white/90 px-3 py-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-400 font-semibold block text-[10px] uppercase tracking-wider mb-0.5">Truck / Vehicle No</span>
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {activeTruckNumber || <span className="text-slate-400 font-normal italic normal-case">Not Assigned</span>}
                </span>
              </div>
              <div className="bg-white/90 px-3 py-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-400 font-semibold block text-[10px] uppercase tracking-wider mb-0.5">Driver Name</span>
                <span className="text-xs font-bold text-slate-800">
                  {activeDriverName || <span className="text-slate-400 font-normal italic">Not Assigned</span>}
                </span>
              </div>
              <div className="bg-white/90 px-3 py-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-400 font-semibold block text-[10px] uppercase tracking-wider mb-0.5">Transit Destination</span>
                <span className="text-xs font-bold text-slate-800">
                  {loadedChallan?.memoDestinationBranch?.name || booking.destinationBranch?.name || booking.deliveryLocation || 'In Transit'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}




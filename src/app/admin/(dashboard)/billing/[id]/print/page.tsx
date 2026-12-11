import { getServerSession } from 'next-auth';
import { redirect, notFound } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Invoice from '@/models/Invoice';
import Booking from '@/models/Booking';
import '@/models/Branch';
import { Button } from '@/components/ui/button';
import { Truck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import PrintButton from '@/components/admin/PrintButton';
import { formatDate } from '@/lib/dateUtils';
import { getInvoiceDisplayState } from '@/lib/invoiceStatusUtils';

const formatCurrency = (n: number) =>
  `₹ ${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const dynamic = 'force-dynamic';

export default async function InvoicePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/admin/login');
  }

  await connectToDatabase();
  Booking.init();

  const invoice = (await Invoice.findById(id)
    .populate({
      path: 'bookings',
      populate: [
        { path: 'bookingBranch', select: 'name code' },
        { path: 'destinationBranch', select: 'name code' },
      ],
    })
    .populate('logisticId', 'name companyName companyLogo gstNumber phone address')
    .lean()) as any;

  if (!invoice || invoice.isDeleted) {
    notFound();
  }

  const sessionLogisticName = (session?.user as any)?.logisticName || 'Trust Logistic';
  const logisticName = invoice.logisticId?.companyName || invoice.logisticId?.name || sessionLogisticName;
  const companyGst = invoice.logisticId?.gstNumber || '';
  const companyPhone = invoice.logisticId?.phone || '';
  const companyAddress = invoice.logisticId?.address || 'Ahmedabad, Gujarat, India';
  const bookings = Array.isArray(invoice.bookings) ? invoice.bookings : [];
  const mergedInvoices: string[] = Array.isArray(invoice.mergedInvoiceNumbers)
    ? invoice.mergedInvoiceNumbers
    : [];

  const breakdown = bookings.reduce(
    (acc: any, b: any) => {
      const c = b?.charges || {};
      acc.freight += Number(c.freightAmount) || 0;
      acc.pf += Number(c.pf) || 0;
      acc.hamali += Number(c.hamali) || 0;
      acc.ddCharge += Number(c.ddCharge) || 0;
      acc.localCollection += Number(c.localCollection) || 0;
      acc.biltyCharge += Number(c.biltyCharge) || 0;
      acc.gst += Number(c.gstAmount) || 0;
      return acc;
    },
    { freight: 0, pf: 0, hamali: 0, ddCharge: 0, localCollection: 0, biltyCharge: 0, gst: 0 }
  );

  const balanceDue = Math.max(0, (Number(invoice.grandTotal) || 0) - (Number(invoice.amountPaid) || 0));
  const displayState = getInvoiceDisplayState(
    invoice.status,
    invoice.invoiceDate,
    invoice.grandTotal,
    invoice.amountPaid
  );
  const paymentHistory: any[] = Array.isArray(invoice.paymentHistory)
    ? [...invoice.paymentHistory].sort(
        (a, b) => new Date(a.paidAt || 0).getTime() - new Date(b.paidAt || 0).getTime()
      )
    : [];

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10 print:p-0 print:m-0 print:max-w-none">
      {/* Top Actions - Hidden in Print */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <Link href="/admin/reports/invoice">
            <Button variant="outline" className="h-9 rounded-[5px] flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <ArrowLeft className="w-4 h-4" /> Back to Invoices
            </Button>
          </Link>
          <Link href={`/admin/billing/${id}`}>
            <Button variant="outline" className="h-9 rounded-[5px] text-xs font-semibold cursor-pointer">
              View Details
            </Button>
          </Link>
        </div>
        <div className="w-full sm:w-auto flex justify-end">
          <PrintButton />
        </div>
      </div>

      {/* Master Invoice Paper Format */}
      <div
        className="bg-white p-6 md:p-10 rounded-xl border border-slate-200 print:shadow-none print:m-0 print:w-full print:border-none print:p-2"
        id="print-area"
        style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
      >
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b-2 border-brand-primary pb-5 mb-5 gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-brand-primary rounded-xl flex items-center justify-center shrink-0">
              <Truck className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{logisticName}</h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">{companyAddress}</p>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-700 font-semibold">
                {companyGst && <span>GSTIN: {companyGst}</span>}
                {companyPhone && <span>Ph: {companyPhone}</span>}
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right flex flex-col items-start sm:items-end w-full sm:w-auto">
            <div className="flex items-center gap-2 mb-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-brand-primary tracking-wider">TAX INVOICE</h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                  displayState.displayStatus === 'paid'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : displayState.displayStatus === 'running'
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : displayState.displayStatus === 'partial'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {displayState.label}
              </span>
            </div>

            <div className="bg-slate-50 px-3.5 py-2 rounded-[5px] border border-slate-200 w-full sm:w-auto text-left">
              <p className="text-xs">
                <span className="text-slate-500 font-medium">Invoice No: </span>
                <strong className="text-sm font-mono text-slate-900">{invoice.invoiceNumber}</strong>
              </p>
              <p className="text-xs mt-0.5">
                <span className="text-slate-500 font-medium">Invoice Date: </span>
                <strong className="text-slate-900">{formatDate(invoice.invoiceDate)}</strong>
              </p>
              {mergedInvoices.length > 0 && (
                <p className="text-[11px] mt-1 text-teal-800">
                  <span className="font-semibold">Merged Invoices: </span>
                  <span className="font-mono font-bold">{mergedInvoices.join(', ')}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Client Details */}
        <div className="bg-slate-50/70 p-4 rounded-[5px] border border-slate-200 mb-5">
          <p className="text-[11px] font-bold text-slate-500 mb-1">Billed To (Client Details)</p>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-bold text-base text-slate-900">{invoice.clientName}</p>
            <div className="flex flex-wrap gap-4 text-xs text-slate-700">
              {invoice.clientGst && (
                <span>
                  <span className="text-slate-500 font-medium">GSTIN: </span>
                  <strong className="font-mono">{invoice.clientGst}</strong>
                </span>
              )}
              {invoice.clientPhone && (
                <span>
                  <span className="text-slate-500 font-medium">Phone: </span>
                  <strong className="tabular-nums">{invoice.clientPhone}</strong>
                </span>
              )}
            </div>
          </div>
          {invoice.clientAddress && <p className="text-xs text-slate-600 mt-1">{invoice.clientAddress}</p>}
        </div>

        {/* Attached LRs Table */}
        <div className="mb-6 border border-slate-300/90 rounded-[5px] overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-brand-primary text-white">
              <tr className="divide-x divide-white/15">
                <th className="py-2 px-2.5 w-10 text-center font-semibold">Sr.</th>
                <th className="py-2 px-2.5 font-semibold">LR Number</th>
                <th className="py-2 px-2.5 font-semibold">Date</th>
                <th className="py-2 px-2.5 font-semibold">Route</th>
                <th className="py-2 px-2.5 font-semibold">Consignee</th>
                <th className="py-2 px-2.5 font-semibold text-center">Pkgs</th>
                <th className="py-2 px-2.5 font-semibold text-center">Weight</th>
                <th className="py-2 px-2.5 font-semibold text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {bookings.map((booking: any, idx: number) => {
                const pkgs =
                  booking.items?.length > 0
                    ? booking.items.reduce((s: number, it: any) => s + (Number(it.packages) || 0), 0)
                    : booking.material?.quantity || 0;
                const weight =
                  booking.items?.length > 0
                    ? booking.items.reduce((s: number, it: any) => s + (Number(it.weight) || 0), 0)
                    : booking.material?.weight || 0;
                const fromBranch = booking.bookingBranch?.name || booking.pickupLocation || 'N/A';
                const toBranch = booking.destinationBranch?.name || booking.deliveryLocation || 'N/A';
                return (
                  <tr key={booking._id.toString()} className="divide-x divide-slate-100">
                    <td className="py-2 px-2.5 text-center text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2.5 font-bold text-slate-900 whitespace-nowrap">LR-{booking.lrNumber}</td>
                    <td className="py-2 px-2.5 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDate(booking.bookingDate)}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 whitespace-nowrap">
                      {fromBranch} &rarr; {toBranch}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700">{booking.consignee?.name || 'N/A'}</td>
                    <td className="py-2 px-2.5 text-center text-slate-700 tabular-nums">{pkgs}</td>
                    <td className="py-2 px-2.5 text-center text-slate-700 tabular-nums whitespace-nowrap">{weight} Kg</td>
                    <td className="py-2 px-2.5 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {(Number(booking.charges?.totalAmount) || 0).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                );
              })}

              {bookings.length < 3 &&
                Array(3 - bookings.length)
                  .fill(0)
                  .map((_, i) => (
                    <tr key={`empty-${i}`} className="h-8 divide-x divide-slate-100">
                      <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {/* Bottom Section (Terms & 7-Charge Breakdown Totals) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6 items-start">
          <div className="md:col-span-7 border border-slate-200 rounded-[5px] p-4 bg-slate-50/70">
            <h4 className="font-bold text-xs text-slate-600 mb-2">Terms &amp; Conditions</h4>
            <ul className="text-xs text-slate-600 list-decimal pl-4 space-y-1 mb-4">
              <li>All disputes are subject to Ahmedabad jurisdiction only.</li>
              <li>Payment is due within 15 days of invoice date.</li>
              <li>Interest at 18% p.a. will be charged on delayed payments.</li>
            </ul>

            <h4 className="font-bold text-xs text-slate-600 mb-1.5 border-t border-slate-200 pt-3">Bank Details</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-700">
              <p><span className="font-semibold">Bank:</span> HDFC Bank</p>
              <p><span className="font-semibold">A/C Name:</span> {logisticName}</p>
              <p><span className="font-semibold">A/C No:</span> 50200012345678</p>
              <p><span className="font-semibold">IFSC:</span> HDFC0001234</p>
            </div>

            {paymentHistory.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200">
                <h4 className="font-bold text-xs text-slate-600 mb-1.5">Payments Received ({paymentHistory.length})</h4>
                <div className="space-y-1 text-[11px] text-slate-700">
                  {paymentHistory.map((p: any, i: number) => (
                    <div key={p._id ? String(p._id) : `print-pay-${i}`} className="flex items-center justify-between gap-2">
                      <span>
                        {formatDate(p.paidAt)} • <strong>{p.mode || 'Cash'}</strong>
                        {p.note ? ` (${p.note})` : ''}
                      </span>
                      <span className="font-bold text-emerald-700 tabular-nums">{formatCurrency(p.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 7-Charge Breakdown Summary Table */}
          <div className="md:col-span-5 border border-slate-300/90 rounded-[5px] overflow-hidden bg-white">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">Freight Amount</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.freight)}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">PF Charges</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.pf)}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">Labour (Hamali)</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.hamali)}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">DD Charge</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.ddCharge)}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">Local Collection</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.localCollection)}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">Bilty Charge</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.biltyCharge)}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-600 font-medium">GST Amount</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(breakdown.gst)}</td>
                </tr>
                <tr className="bg-brand-primary text-white">
                  <td className="py-2.5 px-3 font-bold text-sm">Grand Total</td>
                  <td className="py-2.5 px-3 text-right font-extrabold text-base tabular-nums">{formatCurrency(invoice.grandTotal)}</td>
                </tr>
                <tr className="bg-white">
                  <td className="py-2 px-3 text-emerald-700 font-semibold border-b border-slate-100">Amount Received</td>
                  <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums border-b border-slate-100">{formatCurrency(invoice.amountPaid)}</td>
                </tr>
                <tr className="bg-slate-50">
                  <td className="py-2 px-3 text-slate-800 font-bold text-sm">
                    {displayState.isCurrentMonth && displayState.displayStatus !== 'paid'
                      ? 'Current Bill'
                      : 'Balance Due'}
                  </td>
                  <td
                    className={`py-2 px-3 text-right font-extrabold text-sm tabular-nums ${
                      displayState.isCurrentMonth && displayState.displayStatus !== 'paid'
                        ? 'text-sky-700'
                        : balanceDue > 0
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {formatCurrency(balanceDue)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer & Signatures */}
        <div className="flex justify-end pt-10 border-t border-slate-200 mt-6">
          <div className="text-center w-48">
            <div className="border-b-2 border-slate-400 mb-1.5"></div>
            <p className="text-xs font-semibold text-slate-700">Authorized Signatory</p>
            <p className="text-xs text-slate-800 font-bold">For {logisticName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Invoice from '@/models/Invoice';
import '@/models/Booking';
import '@/models/Branch';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Printer, Pencil, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import InvoiceQuickPayButton from '@/components/admin/InvoiceQuickPayButton';
import { getInvoiceDisplayState } from '@/lib/invoiceStatusUtils';

const formatDate = (d: any) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'N/A';
const formatDateTime = (d: any) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'N/A';
const formatCurrency = (n: any) =>
  `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const dynamic = 'force-dynamic';

export default async function InvoiceViewPage({ params }: { params: Promise<{ id: string }> }) {
  await getServerSession(authOptions);
  const { id } = await params;
  await connectToDatabase();

  const invoice: any = await Invoice.findById(id)
    .populate({
      path: 'bookings',
      populate: [
        { path: 'bookingBranch', select: 'name code' },
        { path: 'destinationBranch', select: 'name code' },
      ],
    })
    .lean();

  if (!invoice || invoice.isDeleted) {
    notFound();
  }

  const bookings = Array.isArray(invoice.bookings) ? invoice.bookings : [];
  const balance = Math.max(0, (Number(invoice.grandTotal) || 0) - (Number(invoice.amountPaid) || 0));
  const displayState = getInvoiceDisplayState(
    invoice.status,
    invoice.invoiceDate,
    invoice.grandTotal,
    invoice.amountPaid
  );
  const rawHistory = Array.isArray(invoice.paymentHistory) ? invoice.paymentHistory : [];
  const paymentHistory =
    rawHistory.length > 0
      ? [...rawHistory].sort(
          (a: any, b: any) => new Date(b.paidAt || 0).getTime() - new Date(a.paidAt || 0).getTime()
        )
      : Number(invoice.amountPaid) > 0
      ? [
          {
            amount: Number(invoice.amountPaid),
            paidAt: invoice.updatedAt || invoice.invoiceDate,
            mode: 'Cash',
            note: 'Initial recorded payment',
            recordedByName: 'System',
          },
        ]
      : [];

  const chargeBreakdown = bookings.reduce(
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

  const statusBadge =
    displayState.displayStatus === 'paid' ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" /> Paid
      </span>
    ) : displayState.displayStatus === 'running' ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
        <Clock className="w-3 h-3" /> Running (Current Month)
      </span>
    ) : displayState.displayStatus === 'partial' ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <Clock className="w-3 h-3" /> {displayState.label}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <AlertCircle className="w-3 h-3" /> Unpaid
      </span>
    );

  return (
    <div className="w-full pb-4 bg-white min-h-[calc(100vh-5rem)] -m-3 sm:-m-5 p-3 sm:p-5">
      <div className="bg-white border border-slate-300/90 rounded-[5px] overflow-hidden">
        {/* Compact Unified Header Bar (Challan View Style) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/admin/reports/invoice">
              <Button
                type="button"
                variant="outline"
                className="h-8 w-8 p-0 rounded-[5px] shrink-0 text-slate-600 hover:text-brand-primary hover:bg-brand-primary/10 border border-slate-200 shadow-none cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                Invoice Details
              </h1>
              <p className="text-xs font-medium text-slate-600 leading-tight mt-0.5">
                Invoice Date: <span className="font-semibold text-slate-800">{formatDate(invoice.invoiceDate)}</span> • <span className="font-semibold text-slate-800">{bookings.length} LRs</span>
              </p>
              {Array.isArray(invoice.mergedInvoiceNumbers) && invoice.mergedInvoiceNumbers.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">Merged Invoices:</span>
                  {invoice.mergedInvoiceNumbers.map((invNo: string) => (
                    <span key={invNo} className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-mono font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                      {invNo}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Center Prominence: Invoice Number & Status */}
          <div className="flex items-center justify-center gap-2.5 bg-white border border-slate-200 rounded-[5px] px-4 py-1.5 shadow-2xs self-start md:self-center">
            <span className="text-xs font-semibold text-slate-500">Invoice No:</span>
            <span className="text-base sm:text-lg font-extrabold text-brand-primary font-mono tracking-tight">
              {invoice.invoiceNumber}
            </span>
            {statusBadge}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <InvoiceQuickPayButton
              invoiceId={id}
              invoiceNumber={invoice.invoiceNumber}
              clientName={invoice.clientName}
              grandTotal={Number(invoice.grandTotal) || 0}
              amountPaid={Number(invoice.amountPaid) || 0}
              status={invoice.status}
              invoiceDate={invoice.invoiceDate ? new Date(invoice.invoiceDate).toISOString() : null}
              variant="button"
            />
            <Link href={`/admin/billing/${id}/edit`}>
              <Button type="button" variant="outline" className="h-8 px-3 rounded-[5px] border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer gap-1.5">
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
            </Link>
            <Link href={`/admin/billing/${id}/print`}>
              <Button type="button" className="h-8 px-3.5 rounded-[5px] bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold cursor-pointer gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </Button>
            </Link>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Section 1: Party & Billing Info */}
          <div>
            <div className="flex items-center gap-2 pb-1.5 mb-2.5 border-b border-slate-200/80">
              <span className="w-1.5 h-3.5 bg-brand-primary rounded-full inline-block" />
              <span className="text-xs font-bold text-slate-700 tracking-wide">
                1. Party &amp; Billing Information
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-white border border-slate-200 rounded-[5px] px-3.5 py-2.5">
                <p className="text-xs font-semibold text-slate-500">Party Name</p>
                <p className="font-bold text-slate-900 mt-0.5 truncate">{invoice.clientName}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-[5px] px-3.5 py-2.5">
                <p className="text-xs font-semibold text-slate-500">GSTIN</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{invoice.clientGst || 'N/A'}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-[5px] px-3.5 py-2.5">
                <p className="text-xs font-semibold text-slate-500">Phone</p>
                <p className="font-bold text-slate-900 tabular-nums mt-0.5">{invoice.clientPhone || 'N/A'}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-[5px] px-3.5 py-2.5">
                <p className="text-xs font-semibold text-slate-500">Address</p>
                <p className="font-semibold text-slate-800 truncate mt-0.5" title={invoice.clientAddress}>{invoice.clientAddress || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Section 2: Attached LRs Table + Vertical LR-Details Financials Side-by-Side */}
          <div>
            <div className="flex items-center justify-between pb-1.5 mb-2.5 border-b border-slate-200/80">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-3.5 bg-brand-primary rounded-full inline-block" />
                <span className="text-xs font-bold text-slate-700 tracking-wide">
                  2. Attached Lorry Receipts &amp; Financial Summary ({bookings.length})
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              <div className="lg:col-span-8 overflow-x-auto border border-slate-300/90 rounded-[5px] bg-white">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50/90 border-b border-slate-200/80 text-xs font-bold text-slate-700">
                    <tr className="divide-x divide-slate-200/80">
                      <th className="py-2 px-2.5 w-10 text-center">Sr.</th>
                      <th className="py-2 px-2.5">LR No</th>
                      <th className="py-2 px-2.5">Date</th>
                      <th className="py-2 px-2.5">Route</th>
                      <th className="py-2 px-2.5">Consignee</th>
                      <th className="py-2 px-2.5 text-center">Pkgs</th>
                      <th className="py-2 px-2.5 text-center">Weight</th>
                      <th className="py-2 px-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                    {bookings.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-6 text-center text-slate-400">No LRs attached to this invoice.</td>
                      </tr>
                    ) : (
                      bookings.map((b: any, idx: number) => {
                        const pkgs = b.items?.reduce((s: number, it: any) => s + (Number(it.packages) || 0), 0) || 0;
                        const wt = b.items?.reduce((s: number, it: any) => s + (Number(it.weight) || 0), 0) || 0;
                        return (
                          <tr key={b._id.toString()} className="hover:bg-slate-50/70 divide-x divide-slate-100">
                            <td className="py-2 px-2.5 text-center text-slate-500 tabular-nums">{idx + 1}</td>
                            <td className="py-2 px-2.5 font-bold text-brand-primary whitespace-nowrap">
                              <Link href={`/admin/bookings/${b._id}`} className="hover:underline">
                                LR-{b.lrNumber}
                              </Link>
                            </td>
                            <td className="py-2 px-2.5 tabular-nums whitespace-nowrap">{formatDate(b.bookingDate)}</td>
                            <td className="py-2 px-2.5 whitespace-nowrap">
                              {b.bookingBranch?.name || 'N/A'} ➔ {b.destinationBranch?.name || 'N/A'}
                            </td>
                            <td className="py-2 px-2.5 max-w-[140px] truncate">{b.consignee?.name || 'N/A'}</td>
                            <td className="py-2 px-2.5 text-center tabular-nums">{pkgs}</td>
                            <td className="py-2 px-2.5 text-center tabular-nums whitespace-nowrap">{wt} kg</td>
                            <td className="py-2 px-2.5 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">{formatCurrency(b.charges?.totalAmount)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Financials Details (LR Details Style Vertical Table) */}
              <div className="lg:col-span-4 border border-slate-300/90 rounded-[5px] overflow-hidden bg-white">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">Freight Amount</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.freight)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">PF Charges</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.pf)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">Labour (Hamali)</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.hamali)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">DD Charge</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.ddCharge)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">Local Collection</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.localCollection)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">Bilty Charge</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.biltyCharge)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 text-slate-600 font-medium">GST Amount</td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 tabular-nums">{formatCurrency(chargeBreakdown.gst)}</td>
                    </tr>
                    <tr className="bg-emerald-50/80 border-t border-emerald-200">
                      <td className="py-2 px-3 font-bold text-emerald-900 text-xs">Grand Total</td>
                      <td className="py-2 px-3 text-right font-extrabold text-sm text-emerald-800 tabular-nums">{formatCurrency(invoice.grandTotal)}</td>
                    </tr>
                    <tr className="bg-white border-t border-slate-200">
                      <td className="py-1.5 px-3 font-semibold text-emerald-700">Amount Paid</td>
                      <td className="py-1.5 px-3 text-right font-bold text-emerald-700 tabular-nums">{formatCurrency(invoice.amountPaid)}</td>
                    </tr>
                    <tr
                      className={
                        displayState.isCurrentMonth && displayState.displayStatus !== 'paid'
                          ? 'bg-sky-50/70 border-t border-sky-200'
                          : balance > 0
                          ? 'bg-rose-50/70 border-t border-rose-200'
                          : 'bg-emerald-50/60 border-t border-emerald-200'
                      }
                    >
                      <td
                        className={`py-2 px-3 font-bold text-xs ${
                          displayState.isCurrentMonth && displayState.displayStatus !== 'paid'
                            ? 'text-sky-800'
                            : balance > 0
                            ? 'text-rose-800'
                            : 'text-emerald-800'
                        }`}
                      >
                        {displayState.isCurrentMonth && displayState.displayStatus !== 'paid'
                          ? 'Current Bill'
                          : 'Balance Due'}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-extrabold text-sm tabular-nums ${
                          displayState.isCurrentMonth && displayState.displayStatus !== 'paid'
                            ? 'text-sky-700'
                            : balance > 0
                            ? 'text-rose-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {formatCurrency(balance)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section 3: Payment History (Installments) */}
          {paymentHistory.length > 0 && (
            <div>
              <div className="flex items-center gap-2 pb-1.5 mb-2.5 border-b border-slate-200/80">
                <span className="w-1.5 h-3.5 bg-emerald-600 rounded-full inline-block" />
                <span className="text-xs font-bold text-slate-700 tracking-wide">
                  3. Payment History &amp; Installments ({paymentHistory.length})
                </span>
              </div>
              <div className="overflow-x-auto border border-slate-300/90 rounded-[5px] bg-white">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-emerald-50/60 border-b border-emerald-200/70 text-xs font-bold text-slate-700">
                    <tr className="divide-x divide-slate-200/80">
                      <th className="py-2 px-2.5 w-10 text-center">Sr.</th>
                      <th className="py-2 px-3">Date &amp; Time</th>
                      <th className="py-2 px-3">Mode</th>
                      <th className="py-2 px-3">Reference / Note</th>
                      <th className="py-2 px-3">Recorded By</th>
                      <th className="py-2 px-3 text-right">Amount Paid (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                    {paymentHistory.map((p: any, pIdx: number) => (
                      <tr key={p._id ? String(p._id) : `pay-${pIdx}`} className="hover:bg-slate-50/70 divide-x divide-slate-100">
                        <td className="py-2 px-2.5 text-center text-slate-500 tabular-nums">{pIdx + 1}</td>
                        <td className="py-2 px-3 tabular-nums whitespace-nowrap">{formatDateTime(p.paidAt)}</td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            {p.mode || 'Cash'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600">{p.note || '—'}</td>
                        <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{p.recordedByName || '—'}</td>
                        <td className="py-2 px-3 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                          {formatCurrency(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import LorryHire from '@/models/LorryHire';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Pencil } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/lib/dateUtils';
import { StatusBadge } from '@/components/admin/StatusBadge';

export default async function LorryHireDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/admin/login');
  }

  await connectToDatabase();
  const lorryHire = await LorryHire.findById(id)
    .populate('fromBranch', 'name code')
    .populate('toBranch', 'name code')
    .populate('truckNo', 'vehicleNumber vehicleType')
    .populate('driver', 'name phone')
    .populate('balancePaidBy', 'name code')
    .populate({
      path: 'challans',
      populate: [
        { path: 'bookings', model: 'Booking' },
        { path: 'memoDestinationBranch', model: 'Branch', select: 'name code' }
      ]
    })
    .lean() as any;

  if (!lorryHire) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl shadow-xs border border-red-100 max-w-md mx-auto mt-10">
        <p className="text-red-500 font-bold text-base mb-3">Lorry Hire Voucher not found</p>
        <Link href="/admin/lorry-hire">
          <Button variant="outline" size="sm">Back to List</Button>
        </Link>
      </div>
    );
  }

  const challans = lorryHire.challans || [];

  return (
    <div className="w-full pb-2">
      {/* Unified Single Sheet View Details Card */}
      <div className="bg-white border border-slate-300/90 shadow-none rounded-xl">
        {/* Unified Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-2.5">
          <div className="flex items-center gap-3">
            <Link href="/admin/lorry-hire">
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
                  {lorryHire.voucherNo}
                </h1>
                <StatusBadge status={lorryHire.status || 'pending'} />
              </div>
              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                Lorry Hire Voucher • {formatDate(lorryHire.date)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/admin/lorry-hire/${id}/edit`}>
              <Button type="button" variant="outline" className="h-8.5 px-3 rounded-[8px] bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 shadow-none transition-colors">
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
            </Link>
            <Link href={`/api/admin/lorry-hire/${id}/pdf`} target="_blank" rel="noopener noreferrer">
              <Button type="button" className="h-8.5 px-3.5 rounded-[8px] bg-brand-primary hover:bg-brand-primary-dark text-white text-xs font-semibold flex items-center gap-1.5 shadow-none transition-colors">
                <Printer className="w-3.5 h-3.5" /> Print
              </Button>
            </Link>
          </div>
        </div>

        <div className="px-4 py-3 space-y-3">
          {/* 1. Metadata Summary Grid */}
          <div className="bg-slate-50/70 border border-slate-200/90 rounded-lg px-4 py-3 grid grid-cols-2 sm:grid-cols-5 gap-x-6 gap-y-2.5">
            <div className="min-w-0">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">From Branch</span>
              <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{lorryHire.fromBranch?.name || 'N/A'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">To Branch</span>
              <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{lorryHire.toBranch?.name || 'N/A'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Truck No.</span>
              <span className="font-bold text-xs text-slate-800 uppercase mt-0.5 block">{lorryHire.truckNo?.vehicleNumber || 'N/A'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Driver Name</span>
              <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{lorryHire.driver?.name || 'Not Specified'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block whitespace-nowrap">Balance Paid By</span>
              <span className="font-semibold text-xs text-slate-800 mt-0.5 block">{lorryHire.balancePaidBy?.name || 'Not Specified'}</span>
            </div>
          </div>

          {/* 2. Assigned Challans & Financial Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {/* Challans List (Takes 2 Columns) */}
            <div className="lg:col-span-2">
              <div className="flex items-center gap-1.5 pb-1 mb-2 border-b border-slate-100">
                <span className="w-1 h-2.5 bg-brand-primary/70 rounded-full inline-block"></span>
                <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                  Assigned Challans ({challans.length})
                </span>
              </div>

              {challans.length > 0 ? (
                <div className="border border-slate-300/90 rounded-lg overflow-hidden bg-white">
                  <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-brand-primary/[0.06] border-b border-brand-primary/20 divide-x divide-slate-200/80 booking-table-header font-semibold uppercase text-slate-600 tracking-wider whitespace-nowrap">
                        <th className="py-2 px-2.5">Challan No</th>
                        <th className="py-2 px-2.5">Station</th>
                        <th className="py-2 px-2.5">CEWB No</th>
                        <th className="py-2 px-2.5 text-center">LRs</th>
                        <th className="py-2 px-2.5 text-center">Pkgs</th>
                        <th className="py-2 px-2.5 text-center">Weight</th>
                        <th className="py-2 px-2.5 text-right">Freight</th>
                        <th className="py-2 px-2.5 text-right text-orange-700">To Pay</th>
                        <th className="py-2 px-2.5 text-right text-emerald-700">Paid</th>
                        <th className="py-2 px-2.5 text-right text-blue-700">T.B.B</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700 bg-white">
                      {challans.map((c: any) => {
                        const totalPackages = c.bookings?.reduce((acc: number, b: any) => acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || b.material?.quantity || 1), 0) || 0;
                        const totalWeight = c.bookings?.reduce((acc: number, b: any) => acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || b.material?.weight || 0), 0) || 0;
                        const totalLRFreight = c.bookings?.reduce((acc: number, b: any) => acc + (Number(b.charges?.freightAmount) || Number(b.charges?.totalAmount) || 0), 0) || 0;
                        
                        const toPayTotal = c.bookings?.reduce((acc: number, b: any) => acc + (b.paymentCondition === 'to_pay' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0;
                        const paidTotal = c.bookings?.reduce((acc: number, b: any) => acc + (b.paymentCondition === 'paid' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0;
                        const tbbTotal = c.bookings?.reduce((acc: number, b: any) => acc + (b.paymentCondition === 'tbb' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0;

                        return (
                          <tr key={c._id} className="hover:bg-slate-50/70 transition-colors divide-x divide-slate-100 whitespace-nowrap">
                            <td className="py-2 px-2.5 font-semibold text-brand-primary tabular-nums uppercase">
                              <Link href={`/admin/challans/${c._id}`} className="hover:underline">
                                {c.branch?.code || 'CH'}-{c.challanNumber}
                              </Link>
                            </td>
                            <td className="py-2 px-2.5 font-semibold text-brand-primary uppercase">{c.memoDestinationBranch?.name || c.memoDestinationBranch?.code || c.memoDestinationBranch || 'N/A'}</td>
                            <td className={`py-2 px-2.5 tabular-nums ${c.cewbNo ? 'font-mono text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                              {c.cewbNo || '-'}
                            </td>
                            <td className="py-2 px-2.5 font-semibold text-slate-800 text-center tabular-nums">{c.bookings?.length || 0}</td>
                            <td className="py-2 px-2.5 text-center tabular-nums">{totalPackages}</td>
                            <td className="py-2 px-2.5 text-center tabular-nums">{totalWeight} KG</td>
                            <td className="py-2 px-2.5 text-right font-semibold tabular-nums">₹{totalLRFreight}</td>
                            <td className="py-2 px-2.5 text-right font-semibold text-orange-600 tabular-nums">
                              {toPayTotal > 0 ? `₹${toPayTotal}` : '-'}
                            </td>
                            <td className="py-2 px-2.5 text-right font-semibold text-emerald-600 tabular-nums">
                              {paidTotal > 0 ? `₹${paidTotal}` : '-'}
                            </td>
                            <td className="py-2 px-2.5 text-right font-semibold text-blue-600 tabular-nums">
                              {tbbTotal > 0 ? `₹${tbbTotal}` : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-brand-primary/[0.04] font-bold text-slate-800 border-t border-brand-primary/20 divide-x divide-slate-200/80 whitespace-nowrap">
                        <td colSpan={3} className="py-2 px-2.5 text-left uppercase text-[11px]">
                          Total Challans: <span className="text-brand-primary font-bold">{challans.length}</span>
                        </td>
                        <td className="py-2 px-2.5 text-center font-bold text-slate-800 tabular-nums">
                          {challans.reduce((acc: number, c: any) => acc + (c.bookings?.length || 0), 0)}
                        </td>
                        <td className="py-2 px-2.5 text-center text-brand-primary font-bold tabular-nums">
                          {challans.reduce((acc: number, c: any) => acc + (c.bookings?.reduce((bAcc: number, b: any) => bAcc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || b.material?.quantity || 1), 0) || 0), 0)}
                        </td>
                        <td className="py-2 px-2.5 text-center text-brand-primary font-bold tabular-nums">
                          {challans.reduce((acc: number, c: any) => acc + (c.bookings?.reduce((bAcc: number, b: any) => bAcc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || b.material?.weight || 0), 0) || 0), 0)} KG
                        </td>
                        <td className="py-2 px-2.5 text-right text-brand-primary font-bold tabular-nums">
                          ₹{challans.reduce((acc: number, c: any) => acc + (c.bookings?.reduce((bAcc: number, b: any) => bAcc + (Number(b.charges?.freightAmount) || Number(b.charges?.totalAmount) || 0), 0) || 0), 0)}
                        </td>
                        <td className="py-2 px-2.5 text-right text-orange-600 font-bold tabular-nums">
                          ₹{challans.reduce((acc: number, c: any) => acc + (c.bookings?.reduce((bAcc: number, b: any) => bAcc + (b.paymentCondition === 'to_pay' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0), 0)}
                        </td>
                        <td className="py-2 px-2.5 text-right text-emerald-600 font-bold tabular-nums">
                          ₹{challans.reduce((acc: number, c: any) => acc + (c.bookings?.reduce((bAcc: number, b: any) => bAcc + (b.paymentCondition === 'paid' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0), 0)}
                        </td>
                        <td className="py-2 px-2.5 text-right text-blue-600 font-bold tabular-nums">
                          ₹{challans.reduce((acc: number, c: any) => acc + (c.bookings?.reduce((bAcc: number, b: any) => bAcc + (b.paymentCondition === 'tbb' ? (Number(b.charges?.totalAmount) || Number(b.charges?.freightAmount) || 0) : 0), 0) || 0), 0)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 border border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
                  No Challans attached to this Lorry Hire.
                </div>
              )}
            </div>

            {/* Financials Summary (Right Side Box) */}
            <div>
              <div className="flex items-center gap-1.5 pb-1 mb-2 border-b border-slate-100">
                <span className="w-1 h-2.5 bg-brand-primary/70 rounded-full inline-block"></span>
                <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                  Financial Summary
                </span>
              </div>

              <div className="border border-slate-300/90 rounded-lg overflow-hidden bg-white">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-white">
                      <td className="py-2 px-3 text-slate-600 font-medium">Total Amount</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-900 tabular-nums">
                        ₹ {Number(lorryHire.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/50">
                      <td className="py-2 px-3 text-slate-600 font-medium">Advance Amount</td>
                      <td className="py-2 px-3 text-right font-semibold text-emerald-600 tabular-nums">
                        ₹ {Number(lorryHire.advanceAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    {Number(lorryHire.commission || 0) > 0 && (
                      <tr className="bg-white">
                        <td className="py-2 px-3 text-slate-600 font-medium">Commission</td>
                        <td className="py-2 px-3 text-right font-semibold text-rose-600 tabular-nums">
                          - ₹ {Number(lorryHire.commission || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    {Number(lorryHire.hamali || 0) > 0 && (
                      <tr className="bg-slate-50/50">
                        <td className="py-2 px-3 text-slate-600 font-medium">Hamali</td>
                        <td className="py-2 px-3 text-right font-semibold text-slate-800 tabular-nums">
                          + ₹ {Number(lorryHire.hamali || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    {Number(lorryHire.tds || 0) > 0 && (
                      <tr className="bg-white">
                        <td className="py-2 px-3 text-slate-600 font-medium">TDS</td>
                        <td className="py-2 px-3 text-right font-semibold text-slate-800 tabular-nums">
                          ₹ {Number(lorryHire.tds || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-emerald-50/80 border-t border-emerald-200">
                      <td className="py-2.5 px-3 text-slate-800 font-bold text-xs uppercase">Balance Amount</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-800 text-sm tabular-nums">
                        ₹ {Number(lorryHire.balanceAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                    {lorryHire.balancePaidBy && (
                      <tr className="bg-white">
                        <td className="py-2 px-3 text-slate-500 font-medium text-[11px]">Balance Payable At</td>
                        <td className="py-2 px-3 text-right font-semibold text-slate-700 text-[11px] uppercase">
                          {lorryHire.balancePaidBy.name} ({lorryHire.balancePaidBy.code})
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Remarks Compact Strip */}
          <div className="border border-slate-200/90 rounded-lg px-3.5 py-2 bg-slate-50/50 flex items-center gap-2 text-xs">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider shrink-0">Remarks:</span>
            <span className="text-slate-700 font-medium">
              {lorryHire.remark || 'No remarks'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Card, CardContent } from '@/components/ui/card';

export default function BookingsLoading() {
  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions Skeleton */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="space-y-1.5">
            <div className="h-4.5 w-32 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-52 bg-slate-100 rounded animate-pulse hidden sm:block" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-8.5 w-8.5 bg-slate-100 border border-slate-200 rounded-lg animate-pulse" />
            <div className="h-9 w-24 bg-brand-primary/20 rounded-lg animate-pulse" />
            <div className="h-9 w-20 bg-slate-100 border border-slate-200 rounded-lg animate-pulse" />
          </div>
        </div>

        {/* Line 2: Slim Filter Strip Skeleton */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
            <div className="h-3.5 w-32 bg-slate-200/80 rounded animate-pulse hidden lg:block" />
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="h-8 w-full sm:w-[220px] bg-white border border-slate-200 rounded-[6px] animate-pulse" />
              <div className="h-8 w-full sm:w-36 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
              <div className="h-8 w-full sm:w-36 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
            </div>
          </div>
        </div>

        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          {/* Desktop View: High-Density Table Skeleton */}
          <div className="overflow-x-auto hidden md:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3.5 w-14 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">LR Number</th>
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5">Consignor (Sender)</th>
                  <th className="py-2.5 px-3.5">Consignee (Receiver)</th>
                  <th className="py-2.5 px-3.5">Route</th>
                  <th className="py-2.5 px-3.5 text-right pr-5">Amount</th>
                  <th className="py-2.5 px-3.5 text-center">Status</th>
                  <th className="py-2.5 px-3.5 text-center w-40">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <tr
                    key={idx}
                    className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60"
                  >
                    <td className="py-2.5 px-3.5 text-center">
                      <div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="h-3.5 w-16 bg-brand-primary/20 rounded animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="h-3.5 w-20 bg-slate-200/80 rounded animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="h-3.5 w-32 bg-slate-200/80 rounded animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="h-3.5 w-32 bg-slate-200/80 rounded animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="h-3.5 w-28 bg-slate-200/80 rounded animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3.5 pr-5">
                      <div className="h-3.5 w-14 bg-slate-200/90 rounded ml-auto animate-pulse" />
                    </td>
                    <td className="py-2 px-3.5 text-center">
                      <div className="h-6 w-24 bg-slate-200/70 rounded-full mx-auto animate-pulse" />
                    </td>
                    <td className="py-2 px-3.5">
                      <div className="flex justify-center gap-1.5">
                        <div className="h-7 w-7 bg-slate-100 rounded-lg animate-pulse" />
                        <div className="h-7 w-7 bg-slate-100 rounded-lg animate-pulse" />
                        <div className="h-7 w-7 bg-slate-100 rounded-lg animate-pulse" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile View: Compact Cards Skeleton */}
          <div className="md:hidden flex flex-col gap-3 p-3 bg-slate-50/50">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-3 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
                  <div className="h-5 w-14 bg-brand-primary/15 rounded animate-pulse" />
                </div>
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="h-3.5 w-40 bg-slate-200/80 rounded animate-pulse" />
                  <div className="h-3.5 w-36 bg-slate-200/80 rounded animate-pulse" />
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                  <div className="h-6 w-24 bg-slate-200/70 rounded-full animate-pulse" />
                  <div className="flex gap-1.5">
                    <div className="h-7 w-7 bg-slate-100 rounded-lg animate-pulse" />
                    <div className="h-7 w-7 bg-slate-100 rounded-lg animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

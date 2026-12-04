import { Card, CardContent } from '@/components/ui/card';

export default function BranchLedgerLoading() {
  return (
    <div className="w-full pb-8 space-y-5">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-white px-5 py-2.5 rounded-xl border border-slate-300/90 gap-3">
        <div className="space-y-1.5">
          <div className="h-4.5 w-44 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-64 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-8 w-44 bg-slate-100 rounded-[6px] animate-pulse" />
          <div className="h-8 w-36 bg-slate-100 rounded-[6px] animate-pulse" />
          <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse" />
          <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse" />
          <div className="h-8 w-28 bg-brand-primary/20 rounded-lg animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="border border-slate-300/90 shadow-none rounded-xl bg-white py-0 gap-0">
            <CardContent className="p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-slate-200/80 animate-pulse shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                <div className="h-6 w-28 bg-slate-200/80 rounded animate-pulse" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="bg-slate-50/70 border-b border-slate-200 py-3 px-5">
          <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-brand-primary/[0.06] text-slate-800 font-semibold uppercase text-[11px] tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15">
              <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
              <th className="py-2.5 px-3.5">Time</th>
              <th className="py-2.5 px-3.5">Type</th>
              <th className="py-2.5 px-3.5">Description (Vigat)</th>
              <th className="py-2.5 px-3.5 text-right">Cash In (+)</th>
              <th className="py-2.5 px-3.5 text-right">Cash Out (-)</th>
              <th className="py-2.5 px-3.5 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80">
            {Array.from({ length: 6 }).map((_, idx) => (
              <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                <td className="py-2.5 px-3 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                <td className="py-2.5 px-3.5"><div className="h-3.5 w-16 bg-slate-200/80 rounded animate-pulse" /></td>
                <td className="py-2.5 px-3.5"><div className="h-5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                <td className="py-2.5 px-3.5"><div className="h-3.5 w-48 bg-slate-200/80 rounded animate-pulse" /></td>
                <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-16 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-16 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-20 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

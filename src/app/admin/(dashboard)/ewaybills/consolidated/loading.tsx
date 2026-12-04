import { Card, CardContent } from '@/components/ui/card';

export default function EwayBillsLoading() {
  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="space-y-1.5">
            <div className="h-4.5 w-52 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-64 bg-slate-100 rounded animate-pulse hidden sm:block" />
          </div>
          <div className="h-9 w-36 bg-brand-primary/20 rounded-lg animate-pulse shrink-0" />
        </div>
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex justify-between items-center gap-2">
          <div className="h-3.5 w-28 bg-slate-200/80 rounded animate-pulse hidden xl:block" />
          <div className="flex flex-wrap gap-2">
            <div className="h-8 w-56 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
            <div className="h-8 w-36 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
            <div className="h-8 w-44 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15">
                <th className="px-3 py-2.5 w-14 text-center">Sr.</th>
                <th className="px-3.5 py-2.5">CEWB No</th>
                <th className="px-3.5 py-2.5">From</th>
                <th className="px-3.5 py-2.5">Date</th>
                <th className="px-3.5 py-2.5">Vehicle No</th>
                <th className="px-3.5 py-2.5">Valid Upto</th>
                <th className="px-3.5 py-2.5 text-center">Total EWBs</th>
                <th className="px-3.5 py-2.5 text-center">Status</th>
                <th className="px-3.5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                  <td className="px-3 py-2.5 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                  <td className="px-3.5 py-2.5"><div className="h-3.5 w-28 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="px-3.5 py-2.5"><div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="px-3.5 py-2.5"><div className="h-3.5 w-20 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="px-3.5 py-2.5"><div className="h-5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="px-3.5 py-2.5"><div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="px-3.5 py-2.5 text-center"><div className="h-5 w-6 bg-slate-200/80 rounded-full mx-auto animate-pulse" /></td>
                  <td className="px-3.5 py-2.5 text-center"><div className="h-5 w-16 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                  <td className="px-3.5 py-2 text-right"><div className="h-7 w-20 bg-slate-100 rounded-lg ml-auto animate-pulse" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

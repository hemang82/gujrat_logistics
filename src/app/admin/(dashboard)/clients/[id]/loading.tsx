import { Card, CardContent } from '@/components/ui/card';

export default function ClientLedgerLoading() {
  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="flex justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-slate-200 rounded-lg animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-4.5 w-48 bg-slate-200 rounded animate-pulse" />
              <div className="h-3 w-32 bg-slate-100 rounded animate-pulse" />
            </div>
          </div>
          <div className="h-8 w-32 bg-slate-100 rounded-lg animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-slate-200 bg-slate-50/50 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="md:col-span-2 p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-2.5 w-16 bg-slate-200 rounded animate-pulse" />
                <div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" />
              </div>
            ))}
          </div>
          <div className="p-5 space-y-2">
            <div className="h-4 w-36 bg-brand-primary/20 rounded animate-pulse" />
            <div className="h-3 w-44 bg-slate-200 rounded animate-pulse" />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15">
                <th className="py-2.5 px-3 w-12 text-center">Sr.</th>
                <th className="py-2.5 px-3.5">Date</th>
                <th className="py-2.5 px-3.5">Particulars</th>
                <th className="py-2.5 px-3.5 text-right">Debit (₹)</th>
                <th className="py-2.5 px-3.5 text-right">Credit (₹)</th>
                <th className="py-2.5 px-3.5 text-right">Balance (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                  <td className="py-2.5 px-3 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                  <td className="py-2.5 px-3.5"><div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="py-2.5 px-3.5"><div className="h-3.5 w-36 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-16 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                  <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-16 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                  <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-20 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

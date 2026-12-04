import { Card, CardContent } from '@/components/ui/card';

export default function ExpensesLoading() {
  return (
    <div className="w-full pb-6 space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border border-slate-300/90 shadow-none rounded-xl bg-white py-0 gap-0">
            <CardContent className="p-5 space-y-2">
              <div className="h-3 w-36 bg-slate-200 rounded animate-pulse" />
              <div className="h-7 w-28 bg-slate-200/80 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="space-y-1.5">
            <div className="h-4.5 w-44 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-56 bg-slate-100 rounded animate-pulse hidden sm:block" />
          </div>
          <div className="h-9 w-28 bg-brand-primary/20 rounded-lg animate-pulse shrink-0" />
        </div>
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-2">
          <div className="h-3.5 w-36 bg-slate-200/80 rounded animate-pulse hidden xl:block" />
          <div className="flex flex-wrap gap-2">
            <div className="h-8 w-40 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
            <div className="h-8 w-64 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3.5 w-16 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5">Category</th>
                  <th className="py-2.5 px-3.5">Description</th>
                  <th className="py-2.5 px-3.5">Vehicle / Driver</th>
                  <th className="py-2.5 px-3.5 text-right">Amount</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {Array.from({ length: 7 }).map((_, idx) => (
                  <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                    <td className="py-2.5 px-3.5 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-3.5 w-20 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-3.5 w-40 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5"><div className="h-3.5 w-28 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-2.5 px-3.5 text-right"><div className="h-3.5 w-20 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                    <td className="py-2 px-3.5 text-right"><div className="h-7 w-20 bg-slate-100 rounded-lg ml-auto animate-pulse" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="md:hidden divide-y divide-slate-200">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="p-4 space-y-2.5">
                <div className="flex justify-between">
                  <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
                  <div className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
                </div>
                <div className="h-3 w-44 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

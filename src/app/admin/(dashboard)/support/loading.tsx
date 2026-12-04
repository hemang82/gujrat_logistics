import { Card, CardContent } from '@/components/ui/card';

export default function SupportLoading() {
  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="space-y-1.5">
            <div className="h-4.5 w-36 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-56 bg-slate-100 rounded animate-pulse hidden sm:block" />
          </div>
          <div className="h-9 w-28 bg-brand-primary/20 rounded-lg animate-pulse shrink-0" />
        </div>
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex justify-between items-center gap-2">
          <div className="h-3.5 w-32 bg-slate-200/80 rounded animate-pulse hidden sm:block" />
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="h-8 w-36 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
            <div className="h-8 w-full sm:w-64 bg-white border border-slate-200 rounded-[6px] animate-pulse" />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15">
                <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
                <th className="py-2.5 px-3.5">Ticket ID</th>
                <th className="py-2.5 px-3.5">Subject</th>
                <th className="py-2.5 px-3.5 text-center">Priority</th>
                <th className="py-2.5 px-3.5 text-center">Status</th>
                <th className="py-2.5 px-3.5">Created</th>
                <th className="py-2.5 px-3.5 text-center">Replies</th>
                <th className="py-2.5 px-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                  <td className="py-2.5 px-3 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                  <td className="py-2.5 px-3.5"><div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="py-2.5 px-3.5"><div className="h-3.5 w-48 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-16 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                  <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-16 bg-slate-200/80 rounded-full mx-auto animate-pulse" /></td>
                  <td className="py-2.5 px-3.5"><div className="h-3.5 w-20 bg-slate-200/80 rounded animate-pulse" /></td>
                  <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-8 bg-slate-200/80 rounded-full mx-auto animate-pulse" /></td>
                  <td className="py-2 px-3.5 text-right"><div className="h-7 w-16 bg-slate-100 rounded-lg ml-auto animate-pulse" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

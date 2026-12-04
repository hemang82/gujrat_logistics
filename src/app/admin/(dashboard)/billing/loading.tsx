import { Card, CardContent } from '@/components/ui/card';

export default function BillingLoading() {
  return (
    <div className="w-full pb-6 space-y-5">
      <div className="bg-white px-5 py-2.5 rounded-xl border border-slate-300/90 space-y-1.5">
        <div className="h-4.5 w-36 bg-slate-200 rounded animate-pulse" />
        <div className="h-3 w-64 bg-slate-100 rounded animate-pulse" />
      </div>
      <div className="h-8 w-72 bg-slate-100 rounded-lg animate-pulse" />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2 border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
          <div className="border-b border-slate-200 px-5 py-3 bg-slate-50/70">
            <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
          </div>
          <CardContent className="p-0">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-slate-200/80">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                    <td className="py-3 px-4"><div className="h-3.5 w-20 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-3 px-4"><div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-3 px-4"><div className="h-3.5 w-32 bg-slate-200/80 rounded animate-pulse" /></td>
                    <td className="py-3 px-4"><div className="h-3.5 w-20 bg-slate-200/80 rounded ml-auto animate-pulse" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
          <div className="border-b border-slate-200 px-5 py-3 bg-slate-50/70">
            <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
          </div>
          <CardContent className="p-5">
            <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

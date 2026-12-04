import { Card, CardContent } from '@/components/ui/card';

interface ReportSkeletonProps {
  showHeader?: boolean;
  kpiCount?: number;
  columns?: number;
}

export default function ReportSkeleton({
  showHeader = true,
  kpiCount = 4,
  columns = 7,
}: ReportSkeletonProps) {
  return (
    <div className="w-full pb-6 space-y-4">
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-5 py-2.5 rounded-xl border border-slate-300/90 gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-slate-200 rounded-lg animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-4.5 w-44 bg-slate-200 rounded animate-pulse" />
              <div className="h-3 w-64 bg-slate-100 rounded animate-pulse hidden sm:block" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse" />
            <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse" />
          </div>
        </div>
      )}

      {kpiCount > 0 && (
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${kpiCount} gap-3`}>
          {Array.from({ length: kpiCount }).map((_, i) => (
            <div key={i} className="bg-white border border-slate-300/90 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-200/80 animate-pulse shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-2.5 w-24 bg-slate-200 rounded animate-pulse" />
                <div className="h-5 w-28 bg-slate-200/80 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      )}

      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="border-b border-slate-200 px-5 py-3 bg-slate-50/60 space-y-2.5">
          <div className="flex justify-between items-center">
            <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
            <div className="h-7 w-48 bg-slate-100 rounded-md animate-pulse hidden sm:block" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="h-9 w-36 bg-white border border-slate-200 rounded-lg animate-pulse" />
            <div className="h-9 w-36 bg-white border border-slate-200 rounded-lg animate-pulse" />
            <div className="h-9 w-44 bg-white border border-slate-200 rounded-lg animate-pulse" />
            <div className="h-9 w-24 bg-brand-primary/20 rounded-lg animate-pulse" />
          </div>
        </div>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] border-b border-brand-primary/20 divide-x divide-brand-primary/15">
                  {Array.from({ length: columns }).map((_, idx) => (
                    <th key={idx} className="py-2.5 px-3.5">
                      <div className="h-3 w-16 bg-slate-200 rounded animate-pulse" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {Array.from({ length: 7 }).map((_, rIdx) => (
                  <tr key={rIdx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                    {Array.from({ length: columns }).map((_, cIdx) => (
                      <td key={cIdx} className="py-2.5 px-3.5">
                        <div className="h-3.5 w-full max-w-[110px] bg-slate-200/80 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

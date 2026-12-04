import { Skeleton } from '@/components/ui/skeleton';

export default function ApiLogsLoading() {
  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-slate-300/90 bg-white px-5 py-2.5 rounded-xl">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-64" />
          </div>
        </div>
      </div>

      <div className="p-3.5 bg-white border border-slate-300/90 rounded-xl flex flex-col md:flex-row gap-3 items-end">
        <Skeleton className="h-8 flex-1 rounded-[6px]" />
        <Skeleton className="h-8 w-44 rounded-[6px]" />
        <Skeleton className="h-8 w-44 rounded-[6px]" />
        <Skeleton className="h-8 w-24 rounded-[6px]" />
        <Skeleton className="h-8 w-16 rounded-[6px]" />
      </div>

      <div className="border border-slate-300/90 rounded-xl bg-white overflow-hidden">
        <div className="bg-brand-primary/[0.06] border-b border-slate-300/80 px-4 py-3 grid grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-3.5 w-24" />
          ))}
        </div>
        <div className="divide-y divide-slate-200/80">
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="px-4 py-3.5 grid grid-cols-5 gap-4 items-center">
              <Skeleton className="h-4 w-32" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-5 w-24 rounded-md" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

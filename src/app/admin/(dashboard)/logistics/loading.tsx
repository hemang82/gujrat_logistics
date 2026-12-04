import { Skeleton } from '@/components/ui/skeleton';

export default function LogisticsLoading() {
  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-slate-300/90 bg-white px-5 py-2.5 rounded-xl">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-64" />
        </div>
        <Skeleton className="h-9 w-40 rounded-lg" />
      </div>

      <div className="border border-slate-300/90 rounded-xl bg-white overflow-hidden">
        <div className="bg-brand-primary/[0.06] border-b border-slate-300/80 px-4 py-3 grid grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-3.5 w-20" />
          ))}
        </div>
        <div className="divide-y divide-slate-200/80">
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="px-4 py-3.5 grid grid-cols-6 gap-4 items-center">
              <Skeleton className="h-4 w-8" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-16 rounded-full mx-auto" />
              <Skeleton className="h-7 w-24 ml-auto rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

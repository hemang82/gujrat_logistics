import { Skeleton } from '@/components/ui/skeleton';

export default function DemoRequestsLoading() {
  return (
    <div className="w-full pb-8 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white px-5 py-2.5 rounded-xl border border-slate-300/90 gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-60" />
          </div>
        </div>
      </div>

      <div className="border border-slate-300/90 rounded-xl bg-white overflow-hidden">
        <div className="border-b border-slate-200/80 px-4 py-3 bg-slate-50/50 flex justify-between items-center gap-4">
          <Skeleton className="h-4 w-28" />
          <div className="flex gap-2.5">
            <Skeleton className="h-8 w-36 rounded-[6px]" />
            <Skeleton className="h-8 w-56 rounded-[6px]" />
          </div>
        </div>
        <div className="bg-brand-primary/[0.06] border-b border-slate-300/80 px-4 py-3 grid grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-3.5 w-20" />
          ))}
        </div>
        <div className="divide-y divide-slate-200/80">
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="px-4 py-3.5 grid grid-cols-6 gap-4 items-center">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-28 rounded-md" />
              <Skeleton className="h-7 w-16 ml-auto rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { Skeleton } from '@/components/ui/skeleton';

export default function AnnouncementsLoading() {
  return (
    <div className="space-y-4 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white px-5 py-2.5 rounded-xl border border-slate-300/90 gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-64" />
          </div>
        </div>
        <Skeleton className="h-9 w-40 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 gap-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="border border-slate-300/90 rounded-xl bg-white p-5">
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="flex-1 flex gap-4">
                <Skeleton className="w-6 h-6 rounded-full shrink-0 mt-1" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-full max-w-xl" />
                  <div className="flex gap-3 pt-1">
                    <Skeleton className="h-6 w-32 rounded-md" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

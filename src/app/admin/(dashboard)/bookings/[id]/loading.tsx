import { Card } from '@/components/ui/card';

export default function BookingDetailsLoading() {
  return (
    <div className="w-full pb-8">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Top Action Bar Skeleton */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-3 border-b border-slate-200 bg-white gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-slate-100 border border-slate-200 rounded-lg animate-pulse" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="h-5 w-28 bg-slate-200 rounded animate-pulse" />
                <div className="h-5 w-20 bg-amber-100 rounded-full animate-pulse" />
              </div>
              <div className="h-3 w-40 bg-slate-100 rounded animate-pulse" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="h-8.5 w-20 bg-emerald-50 border border-emerald-200 rounded-[8px] animate-pulse" />
            <div className="h-8.5 w-24 bg-amber-50 border border-amber-200 rounded-[8px] animate-pulse" />
            <div className="h-8.5 w-16 bg-slate-100 border border-slate-200 rounded-[8px] animate-pulse" />
            <div className="h-8.5 w-28 bg-slate-100 border border-slate-200 rounded-[8px] animate-pulse" />
            <div className="h-8.5 w-24 bg-brand-primary/20 rounded-[8px] animate-pulse" />
          </div>
        </div>

        {/* Body */}
        <div className="px-4 py-3 space-y-3">
          {/* 1. Metadata Summary Bar + QR */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/70 border border-slate-200/90 rounded-lg px-3.5 py-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 flex-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-2.5 w-16 bg-slate-200 rounded animate-pulse" />
                  <div className="h-4 w-20 bg-slate-200/80 rounded animate-pulse" />
                </div>
              ))}
            </div>
            <div className="hidden sm:flex items-center pl-3 border-l border-slate-200 shrink-0">
              <div className="w-[52px] h-[52px] bg-slate-200/80 rounded-lg animate-pulse" />
            </div>
          </div>

          {/* 2. Consignor & Consignee 2-Column Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="border border-slate-200/90 rounded-lg px-3.5 py-3 bg-white space-y-2.5">
                <div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
                <div className="h-4 w-48 bg-slate-200/90 rounded animate-pulse" />
                <div className="flex gap-3">
                  <div className="h-3 w-28 bg-slate-100 rounded animate-pulse" />
                  <div className="h-3 w-32 bg-slate-100 rounded animate-pulse" />
                </div>
                <div className="h-3 w-3/4 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>

          {/* 3. Goods / Packages & Charges 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2 border border-slate-200/90 rounded-lg p-3.5 bg-white space-y-2.5">
              <div className="h-3 w-36 bg-slate-200 rounded animate-pulse" />
              <div className="space-y-2 pt-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-8 w-full bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            </div>

            <div className="border border-slate-200/90 rounded-lg p-3.5 bg-white space-y-2.5">
              <div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex justify-between items-center">
                  <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
                  <div className="h-3.5 w-14 bg-slate-200 rounded animate-pulse" />
                </div>
              ))}
              <div className="border-t border-slate-100 pt-2 flex justify-between items-center">
                <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                <div className="h-5 w-20 bg-brand-primary/20 rounded animate-pulse" />
              </div>
            </div>
          </div>

          {/* 4. Tracking Timeline Card */}
          <div className="border border-slate-200/90 rounded-lg p-3.5 bg-white space-y-2.5">
            <div className="h-3 w-36 bg-slate-200 rounded animate-pulse" />
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-7 w-full bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function BookingPrintLoading() {
  return (
    <div className="w-full pb-10 space-y-4">
      {/* Top Print Action Toolbar Skeleton */}
      <div className="bg-white border border-slate-300/90 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-20 bg-slate-100 border border-slate-200 rounded-lg animate-pulse" />
          <div className="h-4 w-36 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-36 bg-slate-100 border border-slate-200 rounded-lg animate-pulse" />
          <div className="h-8 w-28 bg-brand-primary/20 rounded-lg animate-pulse" />
        </div>
      </div>

      {/* Centered A4 Bilty Print Sheet Skeleton */}
      <div className="max-w-[210mm] mx-auto bg-white border border-slate-300 rounded-lg p-4 space-y-4 shadow-xs">
        {Array.from({ length: 3 }).map((_, slipIdx) => (
          <div
            key={slipIdx}
            className="border border-slate-200 rounded-md overflow-hidden"
          >
            {/* Slip Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-slate-200 animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-4 w-44 bg-slate-200 rounded animate-pulse" />
                  <div className="h-2.5 w-60 bg-slate-100 rounded animate-pulse" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-9 w-24 bg-slate-100 border border-slate-200 rounded animate-pulse" />
                <div className="w-11 h-11 bg-slate-200 rounded animate-pulse" />
              </div>
            </div>

            {/* Consignor / Consignee Band */}
            <div className="grid grid-cols-2 border-b border-slate-200">
              <div className="p-2 border-r border-slate-200 space-y-1.5">
                <div className="h-3 w-32 bg-slate-200/80 rounded animate-pulse" />
                <div className="h-3 w-44 bg-slate-100 rounded animate-pulse" />
              </div>
              <div className="p-2 space-y-1.5">
                <div className="h-3 w-32 bg-slate-200/80 rounded animate-pulse" />
                <div className="h-3 w-44 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>

            {/* Goods & Charges Band */}
            <div className="grid grid-cols-4 gap-2 p-2.5">
              <div className="col-span-2 h-14 bg-slate-100 rounded animate-pulse" />
              <div className="h-14 bg-slate-100 rounded animate-pulse" />
              <div className="h-14 bg-slate-200/70 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

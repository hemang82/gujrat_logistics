export default function PrintStationeryLoading() {
  return (
    <div className="w-full pb-6 space-y-5">
      <div className="bg-white border border-slate-300/90 rounded-xl px-5 py-2.5 flex justify-between items-center gap-3">
        <div className="space-y-1.5">
          <div className="h-4.5 w-56 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-72 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-32 bg-slate-100 rounded-lg animate-pulse" />
          <div className="h-8 w-32 bg-emerald-100 rounded-lg animate-pulse" />
          <div className="h-8 w-24 bg-brand-primary/20 rounded-lg animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 h-64 bg-white border border-slate-300/90 rounded-xl animate-pulse" />
        <div className="lg:col-span-8 h-96 bg-white border border-slate-300/90 rounded-xl animate-pulse" />
      </div>
    </div>
  );
}

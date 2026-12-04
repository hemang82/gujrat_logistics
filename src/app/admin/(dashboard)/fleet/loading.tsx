import { Card, CardContent } from '@/components/ui/card';

export default function FleetLoading() {
  return (
    <div className="w-full pb-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-5 py-3 rounded-xl border border-slate-300/90 gap-3">
        <div className="space-y-1.5">
          <div className="h-4.5 w-36 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-64 bg-slate-100 rounded animate-pulse hidden sm:block" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <Card key={i} className="border border-slate-300/90 shadow-none rounded-xl bg-white py-0 gap-0">
            <CardContent className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-slate-200/80 animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
                  <div className="h-3 w-40 bg-slate-100 rounded animate-pulse" />
                </div>
              </div>
              <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[3, 2].map((cols, idx) => (
          <Card key={idx} className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
            <div className="border-b border-slate-200 px-5 py-2.5 bg-slate-50/70">
              <div className="h-3.5 w-28 bg-slate-200 rounded animate-pulse" />
            </div>
            <CardContent className="p-4">
              <div className={`grid grid-cols-${cols} gap-3`}>
                {Array.from({ length: cols }).map((_, i) => (
                  <div key={i} className="h-24 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <div className="border-b border-slate-200 px-5 py-2.5 bg-slate-50/70">
          <div className="h-3.5 w-48 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="p-6">
          <div className="h-4 w-56 bg-slate-100 rounded mx-auto animate-pulse" />
        </div>
      </Card>
    </div>
  );
}

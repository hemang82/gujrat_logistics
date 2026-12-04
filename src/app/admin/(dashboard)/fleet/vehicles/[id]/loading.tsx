import { Card, CardContent } from '@/components/ui/card';

export default function VehicleDetailLoading() {
  return (
    <div className="space-y-5 w-full pb-6">
      <div className="flex justify-between items-center bg-white px-5 py-2.5 rounded-xl border border-slate-300/90 gap-3">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-slate-200 rounded-lg animate-pulse" />
          <div className="space-y-1.5">
            <div className="h-4.5 w-32 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-52 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
        <div className="h-8 w-32 bg-brand-primary/20 rounded-lg animate-pulse" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0 lg:col-span-1">
          <div className="h-24 bg-slate-200/70 animate-pulse" />
          <CardContent className="p-6 space-y-4">
            <div className="h-6 w-36 bg-slate-200 rounded animate-pulse" />
            <div className="h-5 w-20 bg-slate-100 rounded animate-pulse" />
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-10 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          </CardContent>
        </Card>
        <div className="lg:col-span-2 space-y-5">
          <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
            <div className="border-b border-slate-200 bg-slate-50/80 py-3 px-5">
              <div className="h-3.5 w-44 bg-slate-200 rounded animate-pulse" />
            </div>
            <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </CardContent>
          </Card>
          <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
            <div className="border-b border-slate-200 bg-slate-50/80 py-3 px-5">
              <div className="h-3.5 w-32 bg-slate-200 rounded animate-pulse" />
            </div>
            <CardContent className="p-5">
              <div className="h-16 bg-slate-100 rounded-lg animate-pulse" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

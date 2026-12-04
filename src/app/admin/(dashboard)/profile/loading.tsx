import { Card } from '@/components/ui/card';

export default function ProfileLoading() {
  return (
    <div className="w-full pb-8 space-y-5">
      <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-xl border border-slate-300/90">
        <div className="h-8 w-8 bg-slate-200 rounded-lg animate-pulse" />
        <div className="space-y-1.5">
          <div className="h-4.5 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-52 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[1, 2].map((i) => (
          <Card key={i} className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
            <div className="bg-slate-50/80 border-b border-slate-200 py-3 px-5">
              <div className="h-3.5 w-40 bg-slate-200 rounded animate-pulse" />
            </div>
            <div className="p-5 space-y-4">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="space-y-1.5">
                  <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                  <div className="h-9 w-full bg-slate-100 rounded-md animate-pulse" />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

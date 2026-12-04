import { Card } from '@/components/ui/card';

export default function ReportsHubLoading() {
  return (
    <div className="w-full pb-6 space-y-5">
      <div className="bg-white px-5 py-3 rounded-xl border border-slate-300/90 space-y-1.5">
        <div className="h-4.5 w-40 bg-slate-200 rounded animate-pulse" />
        <div className="h-3 w-64 bg-slate-100 rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="border border-slate-300/90 shadow-none rounded-xl bg-white p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="w-10 h-10 rounded-lg bg-slate-200/80 animate-pulse" />
              <div className="h-5 w-16 rounded-full bg-slate-100 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <div className="h-4 w-36 bg-slate-200 rounded animate-pulse" />
              <div className="h-3 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-3 w-2/3 bg-slate-100 rounded animate-pulse" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function GlobalLoading() {
  return (
    <div className="space-y-6 animate-pulse p-2">
      {/* Top Banner Skeleton */}
      <div className="h-32 rounded-2xl bg-slate-900/60 border border-slate-800/80 p-6 flex flex-col justify-between">
        <div className="h-6 w-1/3 bg-slate-800 rounded-lg"></div>
        <div className="h-4 w-2/3 bg-slate-800/70 rounded-lg"></div>
      </div>

      {/* Grid Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-slate-900/60 border border-slate-800/80 p-4 space-y-3">
            <div className="h-4 w-1/2 bg-slate-800 rounded"></div>
            <div className="h-8 w-3/4 bg-slate-800/70 rounded-lg"></div>
          </div>
        ))}
      </div>

      {/* Table / Main Skeleton */}
      <div className="h-96 rounded-2xl bg-slate-900/60 border border-slate-800/80 p-6 space-y-4">
        <div className="h-6 w-1/4 bg-slate-800 rounded"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 w-full bg-slate-800/50 rounded-xl"></div>
          ))}
        </div>
      </div>
    </div>
  );
}

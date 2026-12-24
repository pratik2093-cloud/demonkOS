export default function DashboardLoading() {
  return (
    <div className="space-y-6 p-2 animate-pulse" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-slate-800/80" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-800/50" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-slate-800/80" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="h-3 w-24 rounded bg-slate-800/70" />
            <div className="h-7 w-20 rounded bg-slate-800" />
            <div className="h-2.5 w-32 rounded bg-slate-800/50" />
          </div>
        ))}
      </div>

      <div className="h-72 rounded-xl border border-slate-800 bg-slate-900/70" />
    </div>
  )
}

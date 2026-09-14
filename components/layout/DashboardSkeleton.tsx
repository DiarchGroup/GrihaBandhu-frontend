export default function DashboardSkeleton() {
  return (
    <div className="w-full flex flex-col gap-6 animate-pulse transition-opacity duration-200 delay-150">
      {/* Page header row */}
      <div className="flex items-center justify-between gap-4">
        <div className="h-8 w-48 rounded-md bg-zinc-800" />
        <div className="h-11 w-40 rounded-full bg-zinc-800" />
      </div>

      {/* Hero panel with the metric card row */}
      <div className="rounded-3xl border border-[#C9923B]/40 bg-[#121214] p-6 sm:p-8 flex flex-col gap-6">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-md bg-zinc-800" />
          <div className="h-3.5 w-80 rounded bg-zinc-800/60" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[104px] rounded-2xl border border-zinc-800/80 bg-[#18181A] p-4.5 flex flex-col justify-between">
              <div className="h-3 w-20 rounded bg-zinc-800" />
              <div className="h-7 w-16 rounded bg-zinc-800" />
            </div>
          ))}
        </div>
      </div>

      {/* Table panel */}
      <div className="rounded-3xl border border-[#C9923B]/40 bg-[#121214] p-5 sm:p-7 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="h-8 w-52 rounded-md bg-zinc-800" />
          <div className="h-12 w-full sm:w-[448px] rounded-full bg-[#161618]" />
        </div>
        <div className="space-y-3">
          <div className="h-12 rounded-2xl bg-[#202023]" />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl bg-[#171719] px-6 py-4">
              <div className="h-4 w-40 rounded bg-zinc-800" />
              <div className="h-4 w-28 rounded bg-zinc-800/70" />
              <div className="h-1.5 w-24 rounded-full bg-zinc-800" />
              <div className="ml-auto h-4 w-24 rounded bg-zinc-800/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

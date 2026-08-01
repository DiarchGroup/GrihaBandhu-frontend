export default function SuperadminLoading() {
  return (
    <div className="w-full flex flex-col gap-6 animate-pulse p-4 sm:p-6">
      {/* Header bar skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E8EAED] bg-white p-5 shadow-sm">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-gray-200 rounded-md" />
          <div className="h-4 w-72 bg-gray-100 rounded-md" />
        </div>
        <div className="h-9 w-32 bg-gray-200 rounded-full" />
      </div>

      {/* Metric Stat Cards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3.5 rounded-xl border border-[#E8EAED] bg-white p-4 shadow-sm">
            <div className="size-11 rounded-lg bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-2 min-w-0">
              <div className="h-3 w-16 bg-gray-100 rounded" />
              <div className="h-6 w-24 bg-gray-200 rounded" />
              <div className="h-3 w-20 bg-gray-100 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Main Table / Data section skeleton */}
      <div className="rounded-xl border border-[#E8EAED] bg-white overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="h-10 w-64 bg-gray-100 rounded-lg" />
          <div className="h-10 w-32 bg-gray-200 rounded-lg" />
        </div>
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="size-9 rounded-md bg-gray-200 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 w-44 bg-gray-200 rounded" />
                <div className="h-3 w-28 bg-gray-100 rounded" />
              </div>
              <div className="h-4 w-20 bg-gray-200 rounded" />
              <div className="h-4 w-24 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

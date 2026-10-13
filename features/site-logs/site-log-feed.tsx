"use client";

import { useQuery } from "@tanstack/react-query";
import { CloudSun, HardHat, Loader2 } from "lucide-react";
import { fetchSiteLogs, sitePhotoUrl, type SiteLogEntry } from "@/lib/site-logs";

function useSiteLogs(projectId: string) {
  return useQuery({
    queryKey: ["site-logs", projectId],
    queryFn: () => fetchSiteLogs(projectId),
    enabled: !!projectId,
    retry: false,
  });
}

function formatDay(isoDay: string): string {
  const d = new Date(`${isoDay}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? isoDay
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 pb-10 pt-6 text-center text-[12.5px] text-white/45">{children}</p>;
}

function SiteLogPhotos({ projectId, log }: { projectId: string; log: SiteLogEntry }) {
  if (log.photoKeys.length === 0) return null;
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {log.photoKeys.map((key, i) => (
        <li key={key}>
          <a href={sitePhotoUrl(projectId, key)} target="_blank" rel="noreferrer">
            <img
              src={sitePhotoUrl(projectId, key)}
              alt={`Site photo ${i + 1}, ${formatDay(log.logDate)}`}
              loading="lazy"
              className="aspect-square w-full rounded-lg border border-white/[0.08] object-cover"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

// Dark-surface feed shared by the homeowner live monitor and the admin and
// supervisor project detail. `photos` switches between the full entries and a
// photos-only view.
export default function SiteLogFeed({
  projectId,
  photosOnly = false,
}: {
  projectId: string;
  photosOnly?: boolean;
}) {
  const { data, isLoading, isError } = useSiteLogs(projectId);

  if (isLoading) {
    return (
      <div className="grid place-items-center py-10 text-white/40">
        <Loader2 className="size-5 animate-spin" aria-label="Loading site logs" />
      </div>
    );
  }
  if (isError) return <Empty>Couldn&apos;t load site logs. Please refresh.</Empty>;

  const logs = (data ?? []).filter((l) => !photosOnly || l.photoKeys.length > 0);
  if (logs.length === 0) {
    return (
      <Empty>
        {photosOnly
          ? "No site photos yet. Photos posted with the daily site log appear here."
          : "No site logs yet. The site team's daily updates appear here."}
      </Empty>
    );
  }

  return (
    <ol className="space-y-3 px-3.5 pb-4 sm:px-4">
      {logs.map((log) => (
        <li key={log.id} className="space-y-3 rounded-xl border border-white/[0.06] bg-[#131211] p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-white/50">
            <time dateTime={log.logDate} className="font-semibold text-[#C9A24D]">
              {formatDay(log.logDate)}
            </time>
            {log.labourCount !== null && (
              <span className="inline-flex items-center gap-1">
                <HardHat className="size-3.5" /> {log.labourCount} workers
              </span>
            )}
            {log.weather && (
              <span className="inline-flex items-center gap-1">
                <CloudSun className="size-3.5" /> {log.weather}
              </span>
            )}
          </div>
          {!photosOnly && (
            <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-white/85">{log.summary}</p>
          )}
          <SiteLogPhotos projectId={projectId} log={log} />
        </li>
      ))}
    </ol>
  );
}

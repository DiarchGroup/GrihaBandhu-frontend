"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Camera, Loader2, Users, Video, WifiOff } from "lucide-react";
import { fetchWithSessionRetry } from "@/lib/projects";
import {
  cameraTitle,
  isLive,
  stillFor,
  toCameras,
  toLogs,
  toStats,
  type SiteCamera,
  type SiteLog,
  type SiteStats,
} from "@/lib/live-monitor";
import { TabSection, HeroStat } from "./shared";

// Badge palette, keyed on the row's colorKey.
function badgeStyles(colorKey?: string): string {
  switch ((colorKey ?? "").toLowerCase()) {
    case "success": return "text-[#22C55E] bg-[#22C55E]/10 ring-[#22C55E]/25";
    case "warning": return "text-[#FB923C] bg-[#FB923C]/10 ring-[#FB923C]/25";
    case "danger":
    case "error":   return "text-[#F04438] bg-[#F04438]/10 ring-[#F04438]/25";
    case "info":    return "text-[#60A5FA] bg-[#60A5FA]/10 ring-[#60A5FA]/25";
    default:        return "text-white/60 bg-white/[0.06] ring-white/[0.12]";
  }
}

export default function CameraTab({ projectId }: { projectId: string }) {
  const [cameras, setCameras] = useState<SiteCamera[]>([]);
  const [logs, setLogs] = useState<SiteLog[]>([]);
  const [stats, setStats] = useState<SiteStats>({ daysOnSite: null, activeCameras: null });
  const [loading, setLoading] = useState(true);
  // camera:view gates the feed, so a 403 is expected, not an error.
  const [forbidden, setForbidden] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) { setLoading(false); return; }
    let active = true;
    (async () => {
      try {
        const res = await fetchWithSessionRetry(
          `/api/v1/projects/${encodeURIComponent(projectId)}/live-monitor`,
          {
            method: "GET",
            credentials: "include",
            headers: { accept: "application/json" },
            cache: "no-store",
          }
        );
        if (!active) return;
        if (res.status === 403) { setForbidden(true); return; }
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        if (!active) return;
        const list = toCameras(body);
        setCameras(list);
        setLogs(toLogs(body));
        setStats(toStats(body));
        setActiveId(list[0]?.id ?? null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [projectId]);

  const activeIndex = Math.max(0, cameras.findIndex((c) => c.id === activeId));
  const active = cameras[activeIndex];
  const liveCount = cameras.filter(isLive).length;

  // An empty collection reads "—": nothing registered isn't a measured zero.
  const DASH = "-";

  return (
    <div className="flex flex-col gap-4">
      {/* Same shell + HeroStat grid the other detail tabs use. */}
      <TabSection title="Live Monitoring" icon={<Camera className="size-4" strokeWidth={1.75} />}>
        <div className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-3">
          <HeroStat
            label="Days on site"
            value={loading || stats.daysOnSite === null ? DASH : String(stats.daysOnSite)}
            icon={<CalendarDays className="size-4" strokeWidth={1.75} />}
          />
          <HeroStat
            label="Cameras"
            value={loading || cameras.length === 0 ? DASH : `${liveCount}/${cameras.length}`}
            // Both render a dash, so the note separates them.
            note={forbidden ? "No access" : cameras.length > 0 ? "live now" : null}
            icon={<Camera className="size-4" strokeWidth={1.75} />}
          />
          <HeroStat
            label="Activity logs"
            value={loading || logs.length === 0 ? DASH : String(logs.length)}
            note={forbidden ? "No access" : logs.length > 0 ? "entries today" : null}
            icon={<Video className="size-4" strokeWidth={1.75} />}
          />
        </div>
      </TabSection>

      {/* Only shown when there are feeds; the stats above already report none. */}
      {(loading || cameras.length > 0) && (
      <TabSection
        title="Camera"
        icon={<Camera className="size-4" strokeWidth={1.75} />}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-5 pb-12 pt-8 text-sm text-white/45">
            <Loader2 className="size-4 animate-spin" /> Loading cameras…
          </div>
        ) : (
          <div className="grid gap-4 px-5 pb-5 lg:grid-cols-[1fr_260px]">
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-zinc-800 bg-[#0D0B0E]">
              <img
                src={stillFor(active, activeIndex)}
                alt={`Feed - ${cameraTitle(active)}`}
                className="absolute inset-0 size-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />

              <div className="absolute left-4 top-4">
                <StatusChip live={isLive(active)} />
              </div>
              {active.activeViewers !== undefined && (
                <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 backdrop-blur-md">
                  <Users className="size-3 text-white/70" strokeWidth={2} />
                  <span className="text-[10px] font-bold tracking-widest text-white/80">
                    {active.activeViewers} watching
                  </span>
                </div>
              )}

              {/* Location leads — "Camera 3" alone says nothing about the view. */}
              <div className="absolute bottom-4 left-5">
                <h3 className="font-[Canela,serif] text-[18px] font-bold leading-none text-white!">
                  {cameraTitle(active)}
                </h3>
                <p className="mt-1.5 text-[11px] text-white/55">{active.name}</p>
              </div>
            </div>

            {/* Camera picker. A single camera needs no rail — the feed is already it. */}
            {cameras.length > 1 && (
              <div className="flex gap-3 overflow-x-auto lg:max-h-[320px] lg:flex-col lg:overflow-y-auto">
                {cameras.map((cam, i) => {
                  const selected = cam.id === active.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => setActiveId(cam.id)}
                      aria-pressed={selected}
                      title={`${cameraTitle(cam)} - ${cam.name}`}
                      className={`group relative aspect-video w-[180px] shrink-0 overflow-hidden rounded-xl border-2 transition-all lg:w-full ${
                        selected
                          ? "border-[#C9A24D] shadow-[0_0_18px_-4px_rgba(201,162,77,0.45)]"
                          : "border-transparent opacity-60 hover:opacity-100"
                      } cursor-pointer`}
                    >
                      <img
                        src={stillFor(cam, i)}
                        alt=""
                        aria-hidden
                        className="absolute inset-0 size-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                      <span className="absolute left-2 top-2">
                        <StatusChip live={isLive(cam)} compact />
                      </span>
                      <span className="absolute bottom-2 left-2.5 block max-w-[85%] truncate text-left text-[11.5px] font-bold text-white">
                        {cameraTitle(cam)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </TabSection>
      )}

      {/* The same payload carries the site activity log. */}
      {!loading && !forbidden && logs.length > 0 && (
        <TabSection title="Site Activity" icon={<Video className="size-4" strokeWidth={1.75} />}>
          <ul className="divide-y divide-white/[0.05] px-5 pb-4">
            {logs.map((log) => (
              <li key={log.id} className="flex items-start gap-3 py-3">
                <span className="mt-1 w-[62px] shrink-0 text-[11px] font-semibold tabular-nums text-white/45">
                  {log.time ?? "-"}
                </span>
                {log.badge && (
                  <span
                    className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${badgeStyles(log.colorKey)}`}
                  >
                    {log.badge}
                  </span>
                )}
                <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-white/75">
                  {log.description}
                </p>
              </li>
            ))}
          </ul>
        </TabSection>
      )}
    </div>
  );
}

function StatusChip({ live, compact = false }: { live: boolean; compact?: boolean }) {
  const pad = compact ? "px-1.5 py-0.5" : "px-3 py-1.5";
  const text = compact ? "text-[8px]" : "text-[10px]";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border backdrop-blur-md ${pad} ${
        live ? "border-[#22C55E]/30 bg-[#22C55E]/20" : "border-white/15 bg-black/45"
      }`}
    >
      {live ? (
        <span className="size-1.5 animate-pulse rounded-full bg-[#22C55E]" />
      ) : (
        <WifiOff className="size-2.5 text-white/50" strokeWidth={2.25} />
      )}
      <span className={`font-bold uppercase tracking-widest ${text} ${live ? "text-[#BBF7D0]" : "text-white/55"}`}>
        {live ? "Live" : "Offline"}
      </span>
    </span>
  );
}

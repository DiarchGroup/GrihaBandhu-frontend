"use client";

import { useState, useEffect } from "react";
import {
  Video, ShieldCheck, Activity, Truck, AlertTriangle, CloudRain,
  Wifi, Camera, Maximize2, Crosshair, HardHat, Clock, CheckCircle2,
  Sparkles, Briefcase
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import PermissionGate from "@/components/dashboard/PermissionGate";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { formatLastUpdated, newestTimestamp } from "@/lib/format-timestamp";
import { HeroStat } from "@/app/(client-portal)/dashboard/_components/detail/shared";

// Camera feeds. Shared by the main viewport and the thumbnail rail so selecting
// a thumbnail swaps the large feed to the same still.
const CAMERAS = [
  { id: 1, name: "Front elevation", image: "/customer/cam-front-elevation.webp" },
  { id: 2, name: "GF column zone", image: "/customer/cam-gf-column-zone.webp" },
  { id: 3, name: "Site overview", image: "/customer/cam-site-overview.webp" },
  { id: 4, name: "Material yard", image: "/customer/cam-material-yard.webp" },
];

// First value that parses as a finite number, else null — the same figure
// appears under different keys depending on the payload shape.
function firstNumber(candidates: unknown[]): number | null {
  for (const c of candidates) {
    if (c === null || c === undefined || c === "") continue;
    const n = Number(c);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export default function LiveMonitorPage() {
  const [activeCam, setActiveCam] = useState(1);
  const activeCamera = CAMERAS.find((c) => c.id === activeCam) ?? CAMERAS[0];
  const { projectId, can } = useProjectAccess();

  // GET /api/v1/projects/:projectId/live-monitor via the BFF proxy, which
  // enforces camera:view server-side. Fetched but not yet rendered — the UI
  // below is still static; this only puts the payload on the wire so the
  // response shape can be inspected before wiring it in.
  const { data: liveMonitor } = useQuery({
    queryKey: ["live-monitor", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "live-monitor"),
    enabled: Boolean(projectId) && can(PERMISSIONS.cameraView),
    retry: false,
  });

  // The project record backs the header name and its last-updated stamp.
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });
  const projectRoot =
    project && !isForbidden(project) ? ((project as any).project ?? project) : null;
  const rawProjectName =
    projectRoot?.projectName ??
    projectRoot?.project_name ??
    projectRoot?.name ??
    "-";
  const projectName = rawProjectName && rawProjectName !== "-"
    ? rawProjectName.trim().charAt(0).toUpperCase() + rawProjectName.trim().slice(1)
    : rawProjectName;

  // Two KPIs read the backend; the rest of this page is still static.
  // FORBIDDEN/loading both fall through to null, which renders as "—".
  const monitor =
    liveMonitor && !isForbidden(liveMonitor) ? (liveMonitor as any) : null;
  const root = monitor?.data ?? monitor;
  const cameras: any[] = Array.isArray(root?.cameras) ? root.cameras : [];
  const logs: any[] = Array.isArray(root?.logs) ? root.logs : [];
  const stats = root?.stats ?? {};

  // Cameras report status: "live" (see the site_cameras seed / repository).
  const camerasOnline = Number.isFinite(Number(stats?.activeCameras))
    ? Number(stats.activeCameras)
    : cameras.filter((c) => c?.status === "live").length;

  // daysOnSite sits at the root; workDaysDone is the same value under stats.
  const daysOnSite = firstNumber([root?.daysOnSite, stats?.workDaysDone]);

  // Watched viewers across live cameras — the closest thing the payload has to
  // "is anything actually being monitored right now".
  const activeViewers = cameras.reduce(
    (sum, c) => sum + (Number.isFinite(Number(c?.activeViewers)) ? Number(c.activeViewers) : 0),
    0
  );

  // Newest of the camera, log and project timestamps. Was hardcoded
  // "20 min ago"; dropped when nothing is dated.
  const lastUpdated = formatLastUpdated(
    newestTimestamp(
      root?.lastUpdatedAt ?? root?.last_updated_at ?? root?.updatedAt ?? root?.updated_at,
      projectRoot?.lastUpdatedAt ?? projectRoot?.last_updated_at ?? projectRoot?.updated_at,
      ...cameras.flatMap((c) => [
        c?.lastSyncAt ?? c?.last_sync_at,
        c?.updatedAt ?? c?.updated_at,
      ]),
      ...logs.flatMap((l) => [
        l?.createdAt ?? l?.created_at,
        l?.occurredAt ?? l?.occurred_at,
        l?.timestamp,
      ])
    )
  );

  // AI-attributed entries in the activity log drive the detection card.
  const aiLogCount = logs.filter((l) =>
    /ai/i.test(String(l?.badge ?? l?.colorKey ?? ""))
  ).length;

  // Camera Control States
  const [snapshotFlash, setSnapshotFlash] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [isAIDetecting, setIsAIDetecting] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => setRecordTime(prev => prev + 1), 1000);
    } else {
      setRecordTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleSnapshot = () => {
    setSnapshotFlash(true);
    setTimeout(() => setSnapshotFlash(false), 200);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <PermissionGate permission={PERMISSIONS.projectView} title="Live Monitor">
      <DemoRestrictedGate title="Live Monitor">
      {/* space-y is generous because the panels' outer glow bleeds past their
          borders - at 32px the gap read as touching. */}
      <div className="-mx-4 -mt-6 -mb-12 min-h-screen sm:-mx-8 bg-black p-3 sm:p-5 md:p-8 space-y-8 sm:space-y-12 lg:space-y-16 font-sans text-white selection:bg-[#C9A24D] selection:text-black animate-fadeIn select-none relative z-0">

        {/* One constrained column so the hero and content share an edge. */}
        <div className="max-w-[1400px] mx-auto w-full space-y-8 sm:space-y-12 lg:space-y-16">

        {/* ── 1. HERO SECTION ────────────────────────── */}
        {/* Gold-bordered panel wrapping the title + KPI row, matching the
            material hub / payments hero. */}
        <div className="relative rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          <PageHeader
            dark
            className="pb-0 mb-0 border-b-0"
            title="Live Monitor"
            // Last Sync rides in the metadata row rather than the `chips` slot,
            // which would stack below and push the KPI grid down. ml-auto floats
            // it to the hero's right edge, level with the meta.
            metadata={
              <>
                <PageHeaderMeta dark label="Project Name" value={<span className="capitalize">{projectName}</span>} icon={Briefcase} labelIcon />
                <PageHeaderMeta
                  dark
                  label="AI Status"
                  value="AI Monitoring available"
                  icon={Sparkles}
                  labelIcon
                />
                {lastUpdated ? (
                  <PageHeaderMeta dark label="Last Updated" value={lastUpdated} icon={Clock} labelIcon />
                ) : null}
              </>
            }
            kpis={
              <>
                <HeroStat
                  label="Camera Online"
                  value={root ? `${camerasOnline}/${cameras.length}` : "-"}
                  image="/customer/camera-lens.webp"
                  imageClassName="scale-[1.08]"
                />
                <HeroStat
                  label="Days On Site"
                  value={daysOnSite === null ? "-" : String(daysOnSite)}
                  image="/customer/site-plan.webp"
                  imageClassName="scale-[1.3]"
                />
                <HeroStat
                  label="AI Detection"
                  value={!root ? "-" : aiLogCount > 0 ? `${aiLogCount}` : "Idle"}
                  image="/customer/ai-detection-mesh.webp"
                />
                <HeroStat
                  label="Stream Health"
                  value={
                    !root
                      ? "-"
                      : cameras.length === 0
                        ? "No feeds"
                        : `${camerasOnline}/${cameras.length}`
                  }
                  unit={activeViewers > 0 ? `${activeViewers} watching` : undefined}
                  image="/customer/stream-heartbeat.webp"
                  imageClassName="translate-y-1"
                />
              </>
            }
          />
        </div>

        {/* ── 2. PREMIUM SURVEILLANCE DASHBOARD ────────────────────────────────── */}
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 lg:gap-8 relative z-10">

          {/* Main Feed */}
          <div className="bg-[#0D0B0E] rounded-[32px] overflow-hidden shadow-2xl border border-zinc-800 relative group aspect-video lg:aspect-auto h-full min-h-[500px]">
            <img src={activeCamera.image} alt={`Live feed - ${activeCamera.name}`} className="absolute inset-0 w-full h-full object-cover opacity-80" />

            {/* AI Detection Overlays (Simulated) */}
            <div className="absolute top-[30%] left-[40%] w-[120px] h-[180px] border-2 border-purple-400 rounded-lg shadow-[0_0_15px_rgba(192,132,252,0.3)] bg-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
              <div className="absolute -top-6 left-0 bg-purple-500 text-white text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm flex items-center gap-1">
                <HardHat className="size-2.5" /> Worker • 98%
              </div>
            </div>

            <div className="absolute top-[60%] right-[20%] w-[80px] h-[60px] border-2 border-yellow-400 rounded-lg shadow-[0_0_15px_rgba(251,146,60,0.3)] bg-yellow-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000 delay-300">
              <div className="absolute -top-6 left-0 bg-yellow-500 text-white text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm flex items-center gap-1">
                <AlertTriangle className="size-2.5" /> Idle Equip
              </div>
            </div>

            {/* Top Overlays */}
            <div className="absolute top-4 left-4 flex gap-2">
              <div className="bg-yellow-500/20 backdrop-blur-md border border-yellow-500/30 px-3 py-1.5 rounded-full flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-yellow-500 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-100">Live</span>
              </div>
            </div>

            <div className="absolute top-4 right-4 flex gap-2">
              <div className="bg-black/40 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-zinc-300">ID: CAM-{activeCamera.id} // Camera {activeCamera.id}</span>
              </div>
              <div className="bg-purple-500/20 backdrop-blur-md border border-purple-500/30 px-3 py-1.5 rounded-full flex items-center gap-1.5">
                <Wifi className="size-3 text-purple-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-purple-100">Network stable</span>
              </div>
            </div>

            {/* Custom Animation Styles */}
            <style dangerouslySetInnerHTML={{
              __html: `
              @keyframes scan {
                0% { left: -10%; }
                100% { left: 110%; }
              }
            `}} />

            {/* AI Status Indicator */}
            {isAIDetecting && (
              <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full flex items-center gap-4 shadow-2xl animate-in slide-in-from-top-2 fade-in duration-300 z-10">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#00E59B] animate-pulse shadow-[0_0_8px_#00E59B]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white">AI Vision Active</span>
                </div>
                <div className="w-px h-3 bg-white/20" />
                <span className="text-[10px] font-mono text-zinc-300">Objects: 4</span>
                <div className="w-px h-3 bg-white/20" />
                <span className="text-[10px] font-mono text-zinc-300">Confidence: 98%</span>
              </div>
            )}

            {/* Snapshot Flash Overlay */}
            <div className={cn("absolute inset-0 bg-white pointer-events-none z-30 transition-opacity duration-200", snapshotFlash ? "opacity-80" : "opacity-0")} />

            {/* AI Scanning Overlay */}
            {isAIDetecting && (
              <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                <div className="absolute top-0 bottom-0 w-1 bg-gradient-to-r from-transparent via-[#00E59B] to-transparent opacity-50 blur-[1px] animate-[scan_3s_linear_infinite]" />
                <div className="absolute inset-0 bg-[#00E59B]/[0.02]" />
              </div>
            )}

            {/* Floating AI Command Dock */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-zinc-800/80 backdrop-blur-[24px] border border-white/10 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-4 group-hover:translate-y-0 shadow-[0_20px_40px_rgba(0,0,0,0.4)] z-20">

              {/* Snapshot */}
              <button
                onClick={handleSnapshot}
                className="relative px-4 py-1.5 rounded-full hover:bg-white/10 active:scale-[0.97] text-white transition-all duration-200 group/btn whitespace-nowrap"
              >
                <div className="flex items-center gap-2">
                  <Camera className="size-3.5 group-hover/btn:scale-110 transition-transform duration-300" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Snapshot</span>
                </div>
                <span className="absolute bottom-1 right-1.5 text-[7px] font-bold text-white/30 opacity-0 group-hover/btn:opacity-100 transition-opacity">S</span>
              </button>

              <div className="w-px h-5 bg-white/10" />

              {/* Record */}
              <button
                onClick={() => setIsRecording(!isRecording)}
                className="relative px-4 py-1.5 rounded-full hover:bg-white/10 active:scale-[0.97] text-white transition-all duration-200 group/btn flex justify-center whitespace-nowrap"
              >
                <div className="flex items-center gap-2">
                  {isRecording ? (
                    <>
                      <span className="size-2 rounded-full bg-[#FF3B30] animate-pulse shadow-[0_0_8px_#FF3B30]" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF3B30] font-mono">REC {formatTime(recordTime)}</span>
                    </>
                  ) : (
                    <>
                      <Video className="size-3.5 group-hover/btn:text-[#FF3B30] transition-colors duration-300" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Record</span>
                    </>
                  )}
                </div>
                <span className="absolute bottom-1 right-1.5 text-[7px] font-bold text-white/30 opacity-0 group-hover/btn:opacity-100 transition-opacity">R</span>
              </button>

              <div className="w-px h-5 bg-white/10" />

              {/* AI Detect */}
              <button
                onClick={() => setIsAIDetecting(!isAIDetecting)}
                className={cn(
                  "relative px-4 py-1.5 rounded-full active:scale-[0.97] text-white transition-all duration-200 group/btn overflow-hidden border flex justify-center whitespace-nowrap",
                  isAIDetecting
                    ? "bg-[#00E59B]/10 border-[#00E59B]/40 shadow-[0_0_20px_rgba(0,229,155,0.2)]"
                    : "bg-gradient-to-r from-purple-900/40 to-teal-900/40 border-[rgba(255,255,255,0.1)] hover:border-[#00E59B]/50 hover:shadow-[0_0_15px_rgba(0,229,155,0.15)]"
                )}
              >
                <div className="flex items-center gap-2 relative z-10">
                  <Sparkles className={cn("size-3.5 transition-transform duration-300", isAIDetecting ? "text-[#00E59B] animate-pulse" : "group-hover/btn:text-[#00E59B]")} />
                  <span className={cn("text-[10px] font-bold uppercase tracking-widest transition-colors", isAIDetecting && "text-[#00E59B]")}>
                    {isAIDetecting ? "Detecting..." : "AI Detect"}
                  </span>
                </div>
                {/* Particle effect simulation inside button */}
                {isAIDetecting && <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-[#00E59B]/20 to-transparent animate-pulse" />}
                <span className="absolute bottom-1 right-1.5 text-[7px] font-bold text-white/30 opacity-0 group-hover/btn:opacity-100 transition-opacity z-10">A</span>
              </button>

              <div className="w-px h-5 bg-white/10" />

              {/* Fullscreen */}
              <button className="relative size-8 flex items-center justify-center hover:bg-white/10 rounded-full text-white transition-all hover:rotate-90 active:scale-[0.9] group/btn duration-200">
                <Maximize2 className="size-3.5 group-hover/btn:scale-110 transition-transform" />
                <span className="absolute bottom-1 right-1 text-[7px] font-bold text-white/30 opacity-0 group-hover/btn:opacity-100 transition-opacity">F</span>
              </button>
            </div>

            {/* Bottom Left Info */}
            <div className="absolute bottom-6 left-6">
              <h3 className="font-serif text-[24px] text-white leading-none mb-1 uppercase">{activeCamera.name}</h3>
              <p className="text-[10px] font-mono text-zinc-400 font-bold tracking-widest">4K STREAM • 60FPS • LATENCY 140MS</p>
            </div>
          </div>

          {/* Secondary Cameras Grid */}
          <div className="flex flex-col gap-4">
            {CAMERAS.map(cam => (
              <div key={cam.id} className={cn(
                "relative bg-zinc-900 rounded-[20px] overflow-hidden flex-1 group cursor-pointer border-2 transition-all duration-300",
                activeCam === cam.id ? "border-[#D4A34A] shadow-[0_0_20px_rgba(212,163,74,0.15)]" : "border-transparent opacity-60 hover:opacity-100"
              )} onClick={() => setActiveCam(cam.id)}>
                <img src={cam.image} alt={cam.name} className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                <div className="absolute top-2 left-2 bg-yellow-500/20 border border-yellow-500/30 px-1.5 py-0.5 rounded-sm flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-yellow-500 animate-pulse" />
                  <span className="text-[8px] font-bold uppercase tracking-widest text-yellow-100">Live</span>
                </div>
                <div className="absolute top-2 right-2 text-[9px] font-mono text-zinc-300 bg-black/40 px-1.5 py-0.5 rounded-sm">
                  Camera {cam.id}
                </div>

                <div className="absolute bottom-3 left-3">
                  <p className="text-[13px] font-bold text-white leading-none mb-1">{cam.name}</p>
                  <p className="text-[8px] text-purple-400 font-mono tracking-widest uppercase">AI ENABLED</p>
                </div>

                <button className="absolute bottom-3 right-3 size-6 bg-black/40 rounded-full grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white hover:text-black"><Maximize2 className="size-3" /></button>
              </div>
            ))}
          </div>
        </div>

        {/* ── 3. ACTIVITY TIMELINE, STATS & AI INSIGHTS ────────────────────────── */}
        <div className="grid lg:grid-cols-3 gap-8 relative z-10">

          {/* Activity Timeline (Operations Log) */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] flex flex-col justify-between">
            <div className="mb-6">
              <h3 className="font-serif text-[24px] tracking-tight leading-none mb-1.5" style={{ color: "#E9E7E4" }}>Activity Timeline</h3>
              <p className="text-[11px] font-medium text-white/50">Chronological site monitor logs.</p>
            </div>

            <div className="flex flex-col items-center justify-center py-10 px-4 text-center my-auto min-h-[200px] rounded-[20px] bg-white/[0.02] border border-dashed border-white/10">
              <div className="size-11 rounded-full bg-white/[0.04] border border-[#C9A24D]/30 grid place-items-center mb-3 text-[#E5C158]">
                <Clock className="size-5" />
              </div>
              <p className="text-[14px] font-semibold text-white/90">No data for now</p>
              <p className="text-[12px] text-zinc-400 mt-1 max-w-xs leading-snug">
                Activity timeline entries will be logged here as construction progresses.
              </p>
            </div>
          </div>

          {/* Site Statistics (Enterprise Analytics) */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] flex flex-col justify-between">
            <div className="mb-6">
              <h3 className="font-serif text-[24px] tracking-tight leading-none mb-1.5" style={{ color: "#E9E7E4" }}>Site Statistics</h3>
              <p className="text-[11px] font-medium text-white/50">Key operational metrics verified today.</p>
            </div>

            <div className="flex flex-col items-center justify-center py-10 px-4 text-center my-auto min-h-[200px] rounded-[20px] bg-white/[0.02] border border-dashed border-white/10">
              <div className="size-11 rounded-full bg-white/[0.04] border border-[#C9A24D]/30 grid place-items-center mb-3 text-[#E5C158]">
                <Activity className="size-5" />
              </div>
              <p className="text-[14px] font-semibold text-white/90">No data for now</p>
              <p className="text-[12px] text-zinc-400 mt-1 max-w-xs leading-snug">
                Key operational metrics will be displayed here once site telemetry is active.
              </p>
            </div>
          </div>

          {/* AI Insights (Intelligent Recommendations) */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] flex flex-col justify-between">
            <div className="mb-6 flex items-center gap-3">
              <div>
                <h3 className="font-serif text-[24px] tracking-tight leading-none mb-1" style={{ color: "#E9E7E4" }}>AI Insights</h3>
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#C9A24D]">Surveillance Agent</p>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center py-10 px-4 text-center my-auto min-h-[200px] rounded-[20px] bg-white/[0.02] border border-dashed border-white/10">
              <div className="size-11 rounded-full bg-white/[0.04] border border-[#C9A24D]/30 grid place-items-center mb-3 text-[#E5C158]">
                <Sparkles className="size-5" />
              </div>
              <p className="text-[14px] font-semibold text-white/90">No data for now</p>
              <p className="text-[12px] text-zinc-400 mt-1 max-w-xs leading-snug">
                AI computer vision insights will appear here when live site streams are analyzed.
              </p>
            </div>
          </div>
        </div>

        {/* ── 4. NEW ENTERPRISE MODULES ────────────────────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-8 relative z-10">

          {/* Site Heatmap & Environment */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] flex flex-col">
            <div className="flex justify-between items-center gap-3 mb-6">
              <div>
                <h3 className="font-serif text-[24px] tracking-tight leading-none mb-1.5" style={{ color: "#E9E7E4" }}>Site map</h3>
                <p className="text-[11px] font-medium text-white/50">Workers density &amp; restricted zones</p>
              </div>
            </div>

            {/* The density blobs and the zone labels are baked into img5, so no
                CSS overlay here - a second set would double up on the artwork. */}
            <div className="relative flex-1 bg-[#0B0B0C] rounded-[18px] min-h-[200px] overflow-hidden isolate">
              <img
                src="/customer/site-heatmap.webp"
                alt="Site map showing worker density and restricted zones"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Equipment Monitoring */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-serif text-[24px] tracking-tight leading-none mb-1.5" style={{ color: "#E9E7E4" }}>Equipment telemetry</h3>
                <p className="text-[11px] font-medium text-white/50">Live data from heavy machinery</p>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center py-10 px-4 text-center my-auto min-h-[200px] rounded-[20px] bg-white/[0.02] border border-dashed border-white/10">
              <div className="size-11 rounded-full bg-white/[0.04] border border-[#C9A24D]/30 grid place-items-center mb-3 text-[#E5C158]">
                <Truck className="size-5" />
              </div>
              <p className="text-[14px] font-semibold text-white/90">No data for now</p>
              <p className="text-[12px] text-zinc-400 mt-1 max-w-xs leading-snug">
                Live machinery telemetry and fuel/runtime tracking will appear here.
              </p>
            </div>
          </div>

        </div>

        </div>
      </div>
      </DemoRestrictedGate>
    </PermissionGate>
  );
}

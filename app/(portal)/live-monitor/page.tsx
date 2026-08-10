"use client";

import { useState, useEffect, useRef } from "react";
import {
  Video, Eye, ShieldCheck, Activity, Users, Truck, AlertTriangle, CloudRain,
  Wifi, Camera, Maximize2, Mic, Crosshair, HardHat, Zap, Clock, Calendar, CheckCircle2,
  TrendingUp, TrendingDown, Thermometer, Droplets, Wind, Sparkles, Plus, PlayCircle,
  FileText, Search, Map, Battery, Wrench, BarChart3, Info, Bell, MapPin
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import PermissionGate from "@/components/dashboard/PermissionGate";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { KPICard } from "@/components/ui/kpi-card";
import { Chip } from "@/components/ui/chip";

// ─── SVG Sparkline Component ───────────────────────────────────────────────
function Sparkline({ data, color = "#2B0A45" }: { data: number[]; color?: string; }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data.map((val, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 30 - ((val - min) / range) * 24;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width="60" height="30" className="overflow-visible" preserveAspectRatio="none">
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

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

const operationalChips = [
  { icon: Activity, label: "Operational", color: "text-purple-500", glow: "shadow-[0_0_10px_rgba(168,85,247,0.4)]" },
  { icon: Video, label: "4 Cameras Live", color: "text-yellow-500", glow: "shadow-[0_0_10px_rgba(234,179,8),0.4)]" },
  { icon: Sparkles, label: "AI Monitoring Enabled", color: "text-[#D4A34A]", glow: "shadow-[0_0_10px_rgba(212,163,74,0.4)]" },
  { icon: Clock, label: "Last Sync 12 sec ago", color: "text-[#8F8A94]", glow: "" }
];

export default function LiveMonitorPage() {
  const [activeCam, setActiveCam] = useState(1);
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
      <div className="flex-1 flex flex-col overflow-hidden bg-[#FFFCF6] p-4 md:p-8 space-y-8 font-sans text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

        {/* ── 1. HERO SECTION ────────────────────────── */}
        <PageHeader
          title="Live Monitor"
          metadata={
            <>
              <PageHeaderMeta label="Project Name" value="Villa Patna Phase 1" />
              <PageHeaderMeta
                label="Cameras"
                value={
                  !root
                    ? "—"
                    : cameras.length === 0
                      ? "No Active Streams"
                      : `${cameras.length} Active Stream${cameras.length === 1 ? "" : "s"}`
                }
                icon={Camera}
              />
              <PageHeaderMeta label="AI Status" value={<><Sparkles className="size-3.5 inline mr-1 text-[#D4A34A]" /> AI Monitoring Enabled</>} />
            </>
          }
          chips={
            <>
              <Chip variant="success" icon={CheckCircle2}>Operational</Chip>
              <Chip variant="default" icon={Clock}>Last Sync 12 sec ago</Chip>
            </>
          }
          kpis={
            <>
              <KPICard
                label="Cameras Online"
                value={root ? `${camerasOnline}/${cameras.length}` : "—"}
                icon={Video}
                trend={cameras.length ? `${Math.round((camerasOnline / cameras.length) * 100)}%` : "No cameras"}
                trendUp={cameras.length > 0 && camerasOnline === cameras.length}
              />
              <KPICard
                label="Days On Site"
                value={daysOnSite === null ? "—" : String(daysOnSite)}
                icon={Calendar}
                trend={daysOnSite === null ? undefined : daysOnSite === 1 ? "Day" : "Days elapsed"}
              />
              <KPICard
                label="AI Detection"
                value={!root ? "—" : aiLogCount > 0 ? "Active" : "Idle"}
                icon={Eye}
                trend={
                  !root
                    ? undefined
                    : aiLogCount > 0
                      ? `${aiLogCount} detection${aiLogCount === 1 ? "" : "s"}`
                      : "No detections"
                }
                trendUp={aiLogCount > 0}
              />
              <KPICard
                label="Stream Health"
                value={
                  !root
                    ? "—"
                    : cameras.length === 0
                      ? "No feeds"
                      : `${Math.round((camerasOnline / cameras.length) * 100)}%`
                }
                icon={Wifi}
                trend={
                  !root
                    ? undefined
                    : cameras.length === 0
                      ? "Awaiting setup"
                      : `${activeViewers} viewer${activeViewers === 1 ? "" : "s"}`
                }
                trendUp={cameras.length > 0 && camerasOnline === cameras.length}
              />
            </>
          }
        />

        {/* ── 2. PREMIUM SURVEILLANCE DASHBOARD ────────────────────────────────── */}
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 relative z-10">

          {/* Main Feed */}
          <div className="bg-[#0D0B0E] rounded-[32px] overflow-hidden shadow-2xl border border-zinc-800 relative group aspect-video lg:aspect-auto h-full min-h-[500px]">
            <img src="dashboard-img.webp" alt="Live Feed" className="absolute inset-0 w-full h-full object-cover opacity-80" />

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
                <span className="text-[10px] font-mono font-bold text-zinc-300">ID: CAM-1 // Camera 1</span>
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
              <h3 className="font-serif text-[24px] text-white leading-none mb-1">FRONT ELEVATION</h3>
              <p className="text-[10px] font-mono text-zinc-400 font-bold tracking-widest">4K STREAM • 60FPS • LATENCY 140MS</p>
            </div>
          </div>

          {/* Secondary Cameras Grid */}
          <div className="flex flex-col gap-4">
            {[
              { id: 1, name: "Front elevation" },
              { id: 2, name: "GF column zone" },
              { id: 3, name: "Site overview" },
              { id: 4, name: "Material yard" }
            ].map(cam => (
              <div key={cam.id} className={cn(
                "relative bg-zinc-900 rounded-[20px] overflow-hidden flex-1 group cursor-pointer border-2 transition-all duration-300",
                activeCam === cam.id ? "border-[#D4A34A] shadow-[0_0_20px_rgba(212,163,74,0.15)]" : "border-transparent opacity-60 hover:opacity-100"
              )} onClick={() => setActiveCam(cam.id)}>
                <img src="dashboard-img.webp" alt={cam.name} className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700" />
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
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm flex flex-col">
            <div className="mb-8">
              <h3 className="font-serif text-[24px] text-[#0D0B0E] leading-none mb-1">Activity Timeline</h3>
              <p className="text-[11px] font-medium text-[#8F8A94]">Chronological site monitor logs.</p>
            </div>

            <div className="relative border-l-2 border-zinc-100 ml-4 space-y-8 pb-4">
              {[
                { time: "10:32", title: "Concrete Pour Started", type: "engineer", icon: CheckCircle2, color: "text-purple-500", bg: "bg-purple-50 border-purple-200" },
                { time: "09:48", title: "Crane Enteyellow Zone", type: "ai", icon: Crosshair, color: "text-[#D4A34A]", bg: "bg-yellow-50 border-yellow-200" },
                { time: "08:21", title: "Material Delivery Completed", type: "ai", icon: Truck, color: "text-[#2B0A45]", bg: "bg-purple-50 border-purple-200" }
              ].map((log, i) => (
                <div key={i} className="relative pl-6 group">
                  <div className={cn("absolute -left-[13px] top-1 size-6 rounded-full border-2 bg-white grid place-items-center z-10 transition-transform group-hover:scale-110", log.color, log.bg)}>
                    <log.icon className="size-3" />
                  </div>
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-[13px] font-bold text-[#0D0B0E]">{log.title}</p>
                    <p className="text-[10px] font-mono text-[#8F8A94] font-bold">{log.time}</p>
                  </div>
                  <span className={cn("text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-sm bg-zinc-100 text-zinc-500", log.type === "ai" && "text-[#D4A34A] bg-yellow-50")}>
                    {log.type === "ai" ? "AI Detection" : "Engineer Verified"}
                  </span>
                </div>
              ))}
            </div>

            <button className="w-full h-11 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] hover:bg-white text-[#0D0B0E] text-[12px] font-bold transition-all flex items-center justify-center gap-2 mt-auto shadow-sm">
              <FileText className="size-4" /> View Full Activity Log
            </button>
          </div>

          {/* Site Statistics (Enterprise Analytics) */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm flex flex-col">
            <div className="mb-8">
              <h3 className="font-serif text-[24px] text-[#0D0B0E] leading-none mb-1">Site Statistics</h3>
              <p className="text-[11px] font-medium text-[#8F8A94]">Key operational metrics verified today.</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-5 border border-[#ECE6DD] rounded-[20px] bg-[#FCFAF6] hover:bg-white transition-colors hover:shadow-md">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-2">Workers on Site</p>
                <p className="font-serif text-[32px] leading-none text-[#0D0B0E] mb-1">--</p>
                <p className="text-[11px] font-medium text-[#65606B]">Active Crew</p>
              </div>
              <div className="p-5 border border-[#ECE6DD] rounded-[20px] bg-[#FCFAF6] hover:bg-white transition-colors hover:shadow-md">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-2">Equipment Active</p>
                <p className="font-serif text-[32px] leading-none text-[#0D0B0E] mb-1">--</p>
                <p className="text-[11px] font-medium text-[#65606B]">Heavy Machinery</p>
              </div>
              <div className="p-5 border border-[#ECE6DD] rounded-[20px] bg-[#FCFAF6] hover:bg-white transition-colors hover:shadow-md">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-2">Safety Compliance</p>
                <p className="font-serif text-[32px] leading-none text-[#0D0B0E] mb-1">--</p>
                <p className="text-[11px] font-medium text-[#65606B]">AI Safety Rating</p>
              </div>
              <div className="p-5 border border-[#ECE6DD] rounded-[20px] bg-[#FCFAF6] hover:bg-white transition-colors hover:shadow-md">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-2">Today's Progress</p>
                <p className="font-serif text-[32px] leading-none text-[#0D0B0E] mb-1">--</p>
                <p className="text-[11px] font-medium text-[#65606B]">Daily schedule delta</p>
              </div>
            </div>

            <button className="w-full h-11 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] hover:bg-white text-[#0D0B0E] text-[12px] font-bold transition-all flex items-center justify-center gap-2 mt-auto shadow-sm">
              <BarChart3 className="size-4" /> View Analytics Matrix
            </button>
          </div>

          {/* AI Insights (Intelligent Recommendations) */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div>
                <h3 className="font-serif text-[24px] text-[#0D0B0E] leading-none mb-1">AI Insights</h3>
                <p className="text-[9px] font-bold uppercase tracking-widest text-[#8F8A94]">Surveillance Agent</p>
              </div>
            </div>
            <p className="text-[11px] font-medium text-[#8F8A94] mb-6">Real-time computer vision highlights.</p>

            <div className="space-y-3 mb-6">
              {[
                { text: "No safety violations detected on site.", icon: ShieldCheck, type: "good" },
                { text: "Tower crane idle for past 12 minutes.", icon: AlertTriangle, type: "warn" },
                { text: "Material stock verification deliveyellow successfully.", icon: CheckCircle2, type: "good" },
                { text: "Weather optimal for outdoor activity.", icon: CloudRain, type: "good" },
                { text: "Current progress matches target schedules.", icon: Activity, type: "good" }
              ].map((insight, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-[16px] border border-[#ECE6DD] bg-[#FCFAF6] hover:bg-white hover:-translate-y-0.5 transition-all shadow-sm">
                  <insight.icon className={cn("size-4 shrink-0", insight.type === "warn" ? "text-yellow-500" : "text-[#2B0A45]")} />
                  <p className="text-[12px] font-medium text-[#0D0B0E]">{insight.text}</p>
                </div>
              ))}
            </div>

            <button className="w-full h-11 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] hover:bg-white text-[#0D0B0E] text-[12px] font-bold transition-all flex items-center justify-center gap-2 mt-auto shadow-sm">
              <Sparkles className="size-4" /> Configure Vision Rules
            </button>
          </div>
        </div>

        {/* ── 4. NEW ENTERPRISE MODULES ────────────────────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-8 relative z-10">

          {/* Site Heatmap & Environment */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-serif text-[24px] text-[#0D0B0E] leading-none mb-1">Site Heatmap</h3>
                <p className="text-[11px] font-medium text-[#8F8A94]">Worker density & restricted zones.</p>
              </div>
              <button className="size-9 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center hover:bg-white transition-colors"><Map className="size-4 text-[#2B0A45]" /></button>
            </div>

            <div className="relative flex-1 bg-zinc-100 rounded-[20px] min-h-[200px] border border-[#ECE6DD] overflow-hidden isolate">
              {/* Simulated Map Background */}
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(#0D0B0E 1px, transparent 1px)", backgroundSize: "20px 20px" }} />

              {/* Heatmap Blobs */}
              <div className="absolute top-1/4 left-1/4 size-32 bg-yellow-500/40 blur-2xl rounded-full animate-pulse" />
              <div className="absolute top-1/2 right-1/4 size-40 bg-purple-500/30 blur-2xl rounded-full" />

              {/* Pins */}
              <div className="absolute top-1/4 left-1/4 flex flex-col items-center -translate-x-1/2 -translate-y-1/2">
                <span className="bg-white p-1 rounded-full shadow-lg border border-[#ECE6DD]"><AlertTriangle className="size-3 text-yellow-500" /></span>
                <span className="bg-white/80 backdrop-blur-md px-2 py-0.5 rounded-full text-[8px] font-bold mt-1 shadow-sm">High Density</span>
              </div>

              <div className="absolute top-1/2 right-1/4 flex flex-col items-center -translate-x-1/2 -translate-y-1/2">
                <span className="bg-white p-1 rounded-full shadow-lg border border-[#ECE6DD]"><MapPin className="size-3 text-purple-500" /></span>
                <span className="bg-white/80 backdrop-blur-md px-2 py-0.5 rounded-full text-[8px] font-bold mt-1 shadow-sm">Safe Zone</span>
              </div>
            </div>
          </div>

          {/* Equipment Monitoring */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-serif text-[24px] text-[#0D0B0E] leading-none mb-1">Equipment Telemetry</h3>
                <p className="text-[11px] font-medium text-[#8F8A94]">Live data from heavy machinery.</p>
              </div>
            </div>

            <div className="space-y-4">
              {[
                { name: "Tower Crane Alpha", status: "Active", fuel: "--", runtime: "--", icon: Wrench },
                { name: "Excavator Unit 03", status: "Idle", fuel: "--", runtime: "--", icon: Zap },
                { name: "Concrete Mixer B", status: "Active", fuel: "--", runtime: "--", icon: Battery }
              ].map((eq, idx) => (
                <div key={idx} className="p-4 rounded-[20px] border border-[#ECE6DD] bg-[#FCFAF6] flex items-center justify-between hover:bg-white transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="size-10 rounded-full bg-white border border-[#ECE6DD] grid place-items-center group-hover:bg-[#2B0A45] group-hover:text-[#D4A34A] transition-colors">
                      <eq.icon className="size-4" />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-[#0D0B0E] mb-0.5">{eq.name}</p>
                      <div className="flex items-center gap-2">
                        <span className={cn("size-1.5 rounded-full", eq.status === "Active" ? "bg-purple-500" : "bg-yellow-500")} />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">{eq.status}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-1">Fuel</p>
                      <div className="flex items-center gap-2 w-20">
                        <div className="h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
                          <div className="h-full bg-[#2B0A45] rounded-full" style={{ width: `0%` }} />
                        </div>
                        <span className="text-[10px] font-bold">{eq.fuel}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-1">Runtime</p>
                      <p className="text-[12px] font-bold">{eq.runtime}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </PermissionGate>
  );
}

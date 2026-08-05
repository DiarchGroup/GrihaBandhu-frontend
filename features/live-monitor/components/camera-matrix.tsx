"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Video,
  Maximize2,
  Signal,
  Camera,
  Check,
  FileText,
  ChevronRight,
  CheckCircle2,
  Truck,
  Clock,
  CloudSun,
  Wind,
  Shield,
  Activity,
  Layers,
  Wrench,
  Sparkles,
  AlertTriangle,
  Loader2,
  Download,
  Eye,
  RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";

type LiveMonitorResponse = {
  cameras: Array<{ id: string; name: string; location: string; status: string; activeViewers: number }>;
  logs: Array<{ id: string; time: string; description: string; badge: string; colorKey: "success" | "info" | "warning" }>;
  stats: {
    activeCameras: number;
    workersToday: number;
    workDaysDone: number;
    photosToday: number;
    delaysThisMonth: number;
    photoArchiveCount: number;
    droneVideos: number;
  };
};

// Project-scoped camera feed (needs camera:view, enforced server-side).
async function fetchLiveMonitor(projectId: string): Promise<LiveMonitorResponse> {
  const payload = await fetchProjectResource<unknown>(projectId, "live-monitor");
  if (isForbidden(payload)) throw new Error("Unable to load live monitor");
  return toLiveMonitorResponse(payload);
}

const EMPTY_STATS: LiveMonitorResponse["stats"] = {
  activeCameras: 0,
  workersToday: 0,
  workDaysDone: 0,
  photosToday: 0,
  delaysThisMonth: 0,
  photoArchiveCount: 0,
  droneVideos: 0,
};

function toLiveMonitorResponse(raw: unknown): LiveMonitorResponse {
  const root: any = (raw as any)?.data ?? raw ?? {};
  if (Array.isArray(root?.cameras) && root?.stats) return root as LiveMonitorResponse;

  const cameras: any[] = Array.isArray(root)
    ? root
    : root.cameras ?? root.feeds ?? root.items ?? [];
  const logs: any[] = root.logs ?? root.events ?? [];

  return {
    cameras: cameras.map((c: any, i: number) => ({
      id: String(c?.id ?? `cam-${i}`),
      name: String(c?.name ?? c?.label ?? `Camera ${i + 1}`),
      location: String(c?.location ?? c?.zone ?? ""),
      status: String(c?.status ?? "offline"),
      activeViewers: Number(c?.activeViewers ?? c?.active_viewers ?? 0) || 0,
    })),
    logs: logs.map((l: any, i: number) => ({
      id: String(l?.id ?? `log-${i}`),
      time: String(l?.time ?? l?.timestamp ?? ""),
      description: String(l?.description ?? l?.message ?? ""),
      badge: String(l?.badge ?? l?.type ?? ""),
      colorKey: (["success", "info", "warning"] as const).includes(l?.colorKey)
        ? l.colorKey
        : "info",
    })),
    stats: { ...EMPTY_STATS, ...(root.stats ?? {}) },
  };
}

// Shown when the backend has no cameras configured yet.
const FALLBACK_CAMERAS: LiveMonitorResponse["cameras"] = [
  { id: "c1", name: "Camera 1", location: "Front Elevation", status: "live", activeViewers: 4 },
  { id: "c2", name: "Camera 2", location: "GF Column Zone", status: "live", activeViewers: 2 },
  { id: "c3", name: "Camera 3", location: "Site Overview", status: "live", activeViewers: 3 },
  { id: "c4", name: "Camera 4", location: "Material Yard", status: "live", activeViewers: 1 },
];

// Custom mock timeline items corresponding to design requirements:
const timelineItems = [
  { time: "10:32", title: "Concrete Pour Started", status: "Engineer Verified", icon: CheckCircle2, color: "text-[#2B123C]", bg: "bg-[#2B123C]/5" },
  { time: "09:48", title: "Crane Entered Zone", status: "AI Detection", icon: Wrench, color: "text-[#C9A24D]", bg: "bg-[#C9A24D]/5" },
  { time: "08:21", title: "Material Delivery Completed", status: "AI Detection", icon: Truck, color: "text-zinc-550", bg: "bg-zinc-100" },
];

export function CameraMatrix() {
  const { projectId } = useProjectAccess();
  const [toastText, setToastText] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["live-monitor", projectId],
    queryFn: () => fetchLiveMonitor(projectId),
    retry: false,
  });

  // Manage active camera indexing for swap logic:
  const [activeCamIdx, setActiveCamIdx] = useState<number>(0);
  const [recording, setRecording] = useState<boolean>(false);
  const [aiAnalysis, setAiAnalysis] = useState<boolean>(true);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  if (isLoading) {
    return (
      <div className="flex h-[40vh] items-center justify-center bg-transparent">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-6 animate-spin text-[#2B123C]" />
          <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing command center...</span>
        </div>
      </div>
    );
  }

  // Length check, not `??`: the backend returns `cameras: []`, which would
  // otherwise leave activeCamera undefined.
  const cameras = data?.cameras?.length ? data.cameras : FALLBACK_CAMERAS;

  // Camera images matching mockups/site aesthetics:
  const cameraImages = [
    "/images/luxury_villa_landscape.webp",
    "/images/luxury_facade_golden_hour.webp",
    "/images/luxury_courtyard_twilight.webp",
    "/images/luxury_penthouse_sunset.webp"
  ];

  // Clamped so a shorter list arriving after a swap can't index out of range.
  const activeIdx = activeCamIdx < cameras.length ? activeCamIdx : 0;
  const activeCamera = cameras[activeIdx];
  const activeImage = cameraImages[activeIdx] ?? cameraImages[0];

  const swapFeeds = (idx: number) => {
    setActiveCamIdx(idx);
    showToast(`Swapped view to ${cameras[idx]?.name ?? "selected camera"}`);
  };

  return (
    <div className="space-y-8 font-sans text-[#0D0B0E]">
      {/* TOAST */}
      {toastText && (
        <div className="fixed top-4 right-4 z-[9999] flex max-w-[340px] items-center gap-3 bg-white/95 backdrop-blur-md text-[#0D0B0E] px-4.5 py-4 rounded-2xl border border-black/[0.05] shadow-[0_20px_50px_rgba(43,18,60,0.06)] animate-fadeIn select-none font-sans">
          <span className="grid size-6 place-items-center rounded-full bg-[#2B123C]/10 text-[#2B123C]">
            <Check className="size-3.5" />
          </span>
          <span className="text-[12.5px] font-bold leading-tight">{toastText}</span>
        </div>
      )}

      {/* ── 1. HERO HEADER: Executive Control Panel ───────────────────────── */}
      <div className="pt-2 pb-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#C9A24D] uppercase leading-none block mb-1">
              LIVE COMMAND CENTER
            </span>
            <h1 className="font-serif font-medium text-[38px] sm:text-[56px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
              Villa Patna Phase 1
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[11.5px] text-zinc-500 font-sans">
              <span className="flex items-center gap-1.5">
                <span className="size-2 bg-[#2B123C] rounded-full animate-pulse" />
                Operational
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">4 Cameras Live</span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="text-zinc-550 flex items-center gap-1">
                <Sparkles className="size-3 text-[#C9A24D]" /> AI Monitoring Enabled
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="font-mono text-zinc-400">Last Sync 12 sec ago</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0 select-none">
            <button
              onClick={() => showToast("Calibrating camera angles & active telemetry feeds...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm animate-fadeIn"
            >
              <RefreshCw className="size-3.5 text-zinc-400" /> Calibrate Streams
            </button>
            <button
              onClick={() => showToast("Opening full site layout blueprint map...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm animate-fadeIn"
            >
              <Maximize2 className="size-3.5 text-zinc-400" /> Site Blueprint
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. TELEMETRY BAR ──────────────────────────────────────────────── */}
      <div className="bg-white border border-black/[0.05] rounded-full px-6 py-3.5 shadow-none flex flex-wrap items-center gap-x-6 gap-y-2 select-none justify-center sm:justify-start">
        <div className="flex items-center gap-1.5 text-[12px] font-sans font-medium text-[#0D0B0E]">
          <span className="size-2 bg-[#EF4444] rounded-full animate-pulse" />
          <span className="font-mono font-semibold">4 Cameras</span>
        </div>
        <span className="h-3.5 w-px bg-black/[0.05] hidden sm:block" />

        {[
          { label: "AI Detection Active", icon: Sparkles },
          { label: "Weather Clear", icon: CloudSun },
          { label: "28°C", icon: CloudSun, font: "font-mono font-semibold" },
          { label: "Wind 6 km/h", icon: Wind, font: "font-mono" },
          { label: "Network Excellent", icon: Signal },
          { label: "4K Recording", icon: Video }
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="flex items-center gap-1.5 text-[12px] font-sans text-zinc-500 font-normal">
              <Icon className="size-3.5 text-zinc-400 shrink-0" />
              <span className={item.font}>{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* ── 3. LIVE CAMERA LAYOUT ─────────────────────────────────────────── */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-10">

        {/* Main Camera (70% width) */}
        <div className="lg:col-span-7 relative aspect-video overflow-hidden rounded-[20px] bg-[#111111] shadow-sm select-none border border-black/[0.04]">
          <img src={activeImage} alt="Active live monitoring feed" className="absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out" />
          <div className="absolute inset-0 bg-black/15" />

          {/* Top Overlays */}
          <div className="absolute top-4 inset-x-4 flex items-center justify-between z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EF4444] text-white rounded-full text-[10px] font-mono font-bold uppercase tracking-wider animate-pulse shadow-md">
              <span className="size-1.5 bg-white rounded-full" /> LIVE
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-white bg-black/45 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 select-all">
                ID: {activeCamera.id.toUpperCase()} // {activeCamera.name}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-white bg-black/45 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                <Signal className="size-3.5 text-emerald-400" /> Network stable
              </span>
            </div>
          </div>

          {/* Bottom Controls Overlay */}
          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between z-10">
            <div className="bg-black/45 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-white text-left">
              <div className="text-[14px] font-bold tracking-tight uppercase font-sans leading-none">{activeCamera.location}</div>
              <div className="text-[9.5px] font-mono mt-1 text-white/50 uppercase leading-none">
                4K Stream • 60fps • Latency 140ms
              </div>
            </div>

            {/* Action pills */}
            <div className="flex items-center gap-2 select-none">
              <button
                onClick={() => showToast(`Snapshot captured from ${activeCamera.name} and saved to Gallery.`)}
                title="Capture Snapshot"
                className="h-10 px-4 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white hover:bg-white text-[11px] font-bold hover:text-[#0D0B0E] transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Camera className="size-4" /> Snapshot
              </button>
              <button
                onClick={() => {
                  setRecording(!recording);
                  showToast(recording ? "Surveillance recording clip saved." : "Live recording clip started...");
                }}
                className={cn(
                  "h-10 px-4 rounded-full backdrop-blur-md border text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md",
                  recording
                    ? "bg-[#EF4444]/20 border-[#EF4444]/40 text-[#EF4444] animate-pulse"
                    : "bg-white/10 border-white/15 text-white hover:bg-white hover:text-[#0D0B0E]"
                )}
              >
                <Video className="size-4" /> {recording ? "Recording..." : "Record Clip"}
              </button>
              <button
                onClick={() => {
                  setAiAnalysis(!aiAnalysis);
                  showToast(aiAnalysis ? "AI Stream analytics overlay hidden." : "AI computer vision overlay enabled.");
                }}
                className={cn(
                  "h-10 px-4 rounded-full backdrop-blur-md border text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md",
                  aiAnalysis
                    ? "bg-[#2B123C]/20 border-[#2B123C]/40 text-emerald-400"
                    : "bg-white/10 border-white/15 text-white hover:bg-white hover:text-[#0D0B0E]"
                )}
              >
                <Sparkles className="size-4" /> AI Detect
              </button>
              <button
                onClick={() => showToast(`Opening ${activeCamera.name} fullscreen stream...`)}
                title="Fullscreen"
                className="grid size-10 place-items-center rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white hover:bg-white hover:text-[#0D0B0E] transition-all cursor-pointer shadow-md"
              >
                <Maximize2 className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Side Camera Previews (30% width) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {cameras.map((camera, idx) => {
            const isSelected = idx === activeIdx;
            const previewImg = cameraImages[idx] ?? cameraImages[0];
            return (
              <div
                key={camera.id}
                onClick={() => swapFeeds(idx)}
                className={cn(
                  "relative aspect-video lg:aspect-auto lg:flex-1 overflow-hidden rounded-[20px] bg-[#111111] cursor-pointer group select-none border transition-all duration-300",
                  isSelected ? "border-[#2B123C]/60 ring-2 ring-[#2B123C]/15" : "border-black/[0.04]"
                )}
              >
                <img src={previewImg} alt={`${camera.name} preview`} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-all" />

                <div className="absolute top-2 inset-x-2 flex items-center justify-between z-10">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#EF4444] text-white rounded-full text-[8px] font-mono font-bold uppercase tracking-wider animate-pulse">
                    LIVE
                  </span>
                  <span className="text-[8px] font-mono text-white/80 bg-black/45 px-1.5 py-0.5 rounded-full border border-white/10">
                    {camera.name}
                  </span>
                </div>

                <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between z-10 gap-1.5">
                  <div className="min-w-0 text-left">
                    <span className="text-[12px] font-serif font-medium text-white truncate block leading-none">{camera.location}</span>
                    <span className="text-[8px] font-mono text-white/50 mt-1 uppercase block">AI Enabled</span>
                  </div>
                  <span className="grid size-6 place-items-center rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-white shrink-0">
                    <Maximize2 className="size-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 4. LOWER PANELS: Timeline, Site Stats, AI Insights ───────────── */}
      <div className="grid gap-8 lg:grid-cols-3">

        {/* Activity Timeline */}
        <div className="bg-white border border-black/[0.05] rounded-[24px] p-7 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-serif font-medium text-[22px] tracking-[-0.03em] leading-tight text-[#0D0B0E] mb-1">
              Activity Timeline
            </h3>
            <p className="text-[11.5px] text-zinc-400 font-sans mb-6">Chronological site monitor logs.</p>
          </div>

          <div className="relative pl-8 space-y-6 flex-1 text-left">
            {/* Timeline thread */}
            <div className="absolute top-2.5 bottom-2.5 left-[15px] w-0.5 bg-zinc-150 rounded" />

            {timelineItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="relative">
                  <span className={cn("absolute -left-[30px] top-0.5 grid size-[26px] place-items-center rounded-full border border-black/[0.04] bg-white shadow-sm z-10 text-[#2B123C]")}>
                    <Icon className="size-3.5" />
                  </span>

                  <div className="flex items-start gap-4">
                    <span className="font-mono text-[11px] font-bold text-zinc-400 shrink-0 mt-0.5 w-[38px]">{item.time}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-[#0D0B0E] leading-tight">{item.title}</p>
                      <span className={cn("inline-block px-2 py-0.5 rounded text-[9px] font-bold mt-1.5 uppercase tracking-wider", item.bg, item.color)}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => showToast("Opening full site logs matrix...")}
            className="mt-6 w-full h-11 inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.04] bg-[#FFFCF6] text-xs font-bold text-zinc-650 hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm select-none"
          >
            <FileText className="size-3.5 text-zinc-400" /> View Full Activity Log
          </button>
        </div>

        {/* Site Statistics (Metric Cards) */}
        <div className="bg-white border border-black/[0.05] rounded-[24px] p-7 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-serif font-medium text-[22px] tracking-[-0.03em] leading-tight text-[#0D0B0E] mb-1">
              Site Statistics
            </h3>
            <p className="text-[11.5px] text-zinc-400 font-sans mb-6">Key operational metrics verified today.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 flex-1">
            {[
              { label: "Workers On Site", val: "42", desc: "Active Crew", color: "#2B123C" },
              { label: "Equipment Active", val: "18", desc: "Heavy Machinery", color: "#2B123C" },
              { label: "Safety Compliance", val: "98%", desc: "AI Safety Rating", color: "#2B123C" },
              { label: "Today's Progress", val: "71%", desc: "Daily schedule delta", color: "#C9A24D" },
            ].map((stat) => (
              <div key={stat.label} className="border border-black/[0.03] bg-[#FFFCF6] rounded-[18px] p-4.5 flex flex-col justify-between text-left">
                <span className="text-[11px] font-sans font-medium uppercase tracking-[0.08em] text-[#8B8B8B] leading-tight">{stat.label}</span>
                <div className="mt-4">
                  <strong className={cn("text-[32px] font-mono font-semibold leading-none block", stat.label === "Today's Progress" ? "text-[#C9A24D]" : "text-[#0D0B0E]")}>
                    {stat.val}
                  </strong>
                  <span className="text-[11.5px] text-zinc-400 mt-1 block truncate">{stat.desc}</span>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => showToast("Opening full analytics report portal...")}
            className="mt-6 w-full h-11 inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.04] bg-[#FFFCF6] text-xs font-bold text-zinc-650 hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm select-none"
          >
            <FileText className="size-3.5 text-zinc-400" /> View Analytics Matrix
          </button>
        </div>

        {/* AI Insights Panel */}
        <div className="bg-white border border-black/[0.05] rounded-[24px] p-7 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 select-none mb-1">
              <span className="relative grid size-8 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C]">
                <span className="absolute size-2 bg-[#C9A24D] rounded-full top-0 right-0 animate-ping" />
                <Sparkles className="size-4.5 text-[#2B123C]" />
              </span>
              <div>
                <h3 className="font-serif font-medium text-[20px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">AI Insights</h3>
                <p className="text-[8px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">Surveillance Agent</p>
              </div>
            </div>
            <p className="text-[11.5px] text-zinc-400 font-sans mb-6">Real-time computer vision highlights.</p>
          </div>

          <div className="space-y-2 text-[12px] select-none leading-relaxed flex-1 flex flex-col justify-end text-left">
            {[
              { text: "No safety violations detected on site.", type: "success" },
              { text: "Tower crane idle for past 12 minutes.", type: "warning" },
              { text: "Material stock verification delivered successfully.", type: "success" },
              { text: "Weather optimal for outdoor activity.", type: "success" },
              { text: "Current progress matches target schedules.", type: "success" }
            ].map((insight, idx) => (
              <div key={idx} className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-[14px] flex items-center gap-2.5 text-zinc-650">
                <span className="grid size-5 place-items-center rounded-full shrink-0">
                  {insight.type === "success" ? (
                    <CheckCircle2 className="size-4.5 text-[#2B123C]" />
                  ) : (
                    <AlertTriangle className="size-4.5 text-[#C9A24D] animate-pulse" />
                  )}
                </span>
                <span className="truncate">{insight.text}</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => showToast("Opening full AI telemetry configuration panel...")}
            className="mt-6 w-full h-11 inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.04] bg-[#FFFCF6] text-xs font-bold text-zinc-650 hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm select-none"
          >
            <Sparkles className="size-3.5 text-zinc-400" /> Configure Vision Rules
          </button>
        </div>

      </div>

    </div>
  );
}

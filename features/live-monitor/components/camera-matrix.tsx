"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Video,
  Maximize2,
  Users,
  Signal,
  Camera,
  Check,
  FileText,
  Users2,
  CalendarDays,
  Clock,
  ChevronRight,
  CheckCircle2,
  Truck,
  ClipboardCheck,
  Layers,
} from "lucide-react";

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

async function fetchLiveMonitor(): Promise<LiveMonitorResponse> {
  const response = await fetch("/api/live-monitor");
  if (!response.ok) throw new Error("Unable to load live monitor");
  return response.json();
}

// Static activity log to match the mockup (icon dot + title + location · camera).
const activityLog = [
  { time: "09:15 AM", title: "Concrete casting completed at GF slab.", where: "Front elevation · Camera 1", icon: CheckCircle2, color: "text-[#22C55E]", bg: "bg-[#22C55E]/10" },
  { time: "10:30 AM", title: "Steel binding in progress at 1st floor.", where: "Column zone · Camera 2", icon: Layers, color: "text-[#D6A34A]", bg: "bg-[#D6A34A]/10" },
  { time: "11:45 AM", title: "Material delivery: TMT steel received.", where: "Material yard · Camera 4", icon: Truck, color: "text-blue-600", bg: "bg-blue-500/10" },
  { time: "01:10 PM", title: "Site inspection conducted.", where: "Site overview · Camera 3", icon: ClipboardCheck, color: "text-[#22C55E]", bg: "bg-[#22C55E]/10" },
];

export function CameraMatrix() {
  const [toastText, setToastText] = useState<string | null>(null);
  const { data } = useQuery({ queryKey: ["live-monitor"], queryFn: fetchLiveMonitor });
  const [hoveredCameraId, setHoveredCameraId] = useState<string | null>(null);

  const cameras = data?.cameras ?? [];
  const primaryCamera = cameras[0];
  const secondaryCameras = cameras.slice(1, 4);
  const stats = data?.stats;

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const siteStats = [
    { label: "Workers today", val: String(stats?.workersToday ?? 32), sub: "On site", icon: Users2 },
    { label: "Work days done", val: String(stats?.workDaysDone ?? 46), sub: "Days", icon: CalendarDays },
    { label: "Photos today", val: String(stats?.photosToday ?? 128), sub: "Captured", icon: Camera },
    { label: "Delays this month", val: String(stats?.delaysThisMonth ?? 2).padStart(2, "0"), sub: "Days", icon: Clock },
  ];

  const actionLinks = [
    { label: "View all site photos", icon: Camera, onClick: () => showToast(`Opening photo archive - all ${stats?.photoArchiveCount ?? 1044} site photos...`) },
    { label: `Drone videos (${stats?.droneVideos ?? 0})`, icon: Video, onClick: () => showToast(`Opening drone video archive...`) },
    { label: "Download activity report", icon: FileText, onClick: () => showToast("Downloading full activity report PDF...") },
  ];

  return (
    <div className="space-y-5 sm:space-y-6 font-sans text-[#111111]">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:top-6 sm:right-6 z-[9999] flex sm:max-w-[360px] items-center gap-3 bg-white text-[#111111] px-4 py-3.5 rounded-[16px] border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.08)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#22C55E]/10 text-[#22C55E] shrink-0">
            <Check className="size-3.5" />
          </span>
          <span className="font-inter text-sm font-semibold">{toastText}</span>
        </div>
      )}

      {/* TOP SITE CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 bg-white border border-[#E5E7EB] rounded-2xl p-3 sm:p-4 shadow-sm">
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-3 font-mono text-[10px] sm:text-xs uppercase text-[#6B7280] font-bold w-full sm:w-auto">
          <span className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#22C55E]/20 bg-[#22C55E]/10 py-2.5 px-3 text-[#0B7A4B] whitespace-nowrap">
            <span className="size-1.5 bg-[#22C55E] rounded-full animate-pulse" />
            {stats?.activeCameras ?? 4} Streams Online
          </span>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[10px] sm:text-xs font-bold text-[#111111] py-2.5 px-3 hover:bg-neutral-50 transition-all cursor-pointer shadow-sm"
            onClick={() => showToast("Opening photo archive - today's site snaps...")}
            type="button"
          >
            <Camera className="size-3.5 text-[#6B7280]" /> Snapshots
          </button>
        </div>
        <span className="hidden md:inline truncate font-mono text-[10px] sm:text-xs uppercase text-[#6B7280] font-bold">
          Ref: GRB-2026-0412 // telemetry.matrix.active
        </span>
      </div>

      {/* CAMERA GRID */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        {/* PRIMARY CAMERA */}
        <div
          className="lg:col-span-8 relative aspect-video overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#111111] shadow-sm group"
          onMouseEnter={() => setHoveredCameraId("cam-1")}
          onMouseLeave={() => setHoveredCameraId(null)}
        >
          <img src="/images/construction_site.png" alt="Front elevation live camera feed" className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-90" />
          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-all" />

          <div className="absolute top-3 sm:top-4 inset-x-3 sm:inset-x-4 flex items-center justify-between z-10">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EF4444] text-white rounded-full text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider animate-pulse shadow-sm">
              <span className="size-1.5 bg-white rounded-full" /> Live Stream
            </span>
            <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono text-white bg-black/55 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
              <Signal className="size-3.5 text-[#22C55E]" /> HD 1080P<span className="hidden sm:inline"> // STABLE // 100%</span>
            </span>
          </div>

          <div className="absolute inset-x-3 sm:inset-x-4 bottom-3 sm:bottom-4 flex items-end justify-between z-10">
            <div className="bg-black/55 backdrop-blur-md p-2.5 sm:p-3 rounded-xl border border-white/10 text-white min-w-0 max-w-[50%] sm:max-w-none">
              <div className="text-xs font-bold uppercase">{primaryCamera ? primaryCamera.name : "Camera 1"}</div>
              <div className="text-[9px] sm:text-[10px] text-white/60 font-mono mt-1 uppercase truncate">
                <span className="hidden sm:inline">Location: </span>{primaryCamera ? primaryCamera.location : "Front elevation"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] text-white font-mono bg-black/55 backdrop-blur-md px-2.5 py-2 rounded-xl border border-white/10 font-bold whitespace-nowrap">
                <Users className="size-3.5 text-[#22C55E]" /> {primaryCamera?.activeViewers ?? 2}<span className="hidden sm:inline"> VIEWERS</span>
              </span>
              <button
                className="grid size-9 place-items-center rounded-xl bg-white/95 text-[#111111] hover:bg-[#0B7A4B] hover:text-white transition-all cursor-pointer shadow-md"
                onClick={() => showToast("Opening Camera 1 fullscreen stream...")}
                type="button"
              >
                <Maximize2 className="size-4" />
              </button>
            </div>
          </div>

          {hoveredCameraId === "cam-1" && (
            <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] hidden sm:flex items-center justify-center gap-3 animate-fadeIn z-20">
              <button onClick={() => showToast("Snapshot captured and saved to Gallery.")} className="px-4 py-2 bg-white text-[#111111] text-xs font-bold rounded-xl hover:bg-[#0B7A4B] hover:text-white transition-all cursor-pointer shadow-md">Snapshot</button>
              <button onClick={() => showToast("Downloading latest 10-minute security clip...")} className="px-4 py-2 bg-white text-[#111111] text-xs font-bold rounded-xl hover:bg-[#0B7A4B] hover:text-white transition-all cursor-pointer shadow-md">Download Clip</button>
            </div>
          )}
        </div>

        {/* SECONDARY CAMERAS */}
        <div className="lg:col-span-4 grid grid-cols-1 gap-3 sm:gap-4 lg:flex lg:flex-col">
          {(secondaryCameras.length ? secondaryCameras : [
            { id: "c2", name: "Camera 2", location: "GF column zone", status: "live", activeViewers: 0 },
            { id: "c3", name: "Camera 3", location: "Site overview", status: "live", activeViewers: 0 },
            { id: "c4", name: "Camera 4", location: "Material yard", status: "live", activeViewers: 0 },
          ]).map((camera) => (
            <div
              key={camera.id}
              className="relative aspect-video lg:aspect-auto lg:min-h-0 lg:flex-1 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#111111] shadow-sm group"
              onMouseEnter={() => setHoveredCameraId(camera.id)}
              onMouseLeave={() => setHoveredCameraId(null)}
            >
              <img src="/images/construction_site.png" alt={`${camera.name} feed`} className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-90" />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-all" />
              <div className="absolute top-2 inset-x-2 sm:inset-x-3 flex items-center justify-between z-10">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#EF4444]/90 text-white rounded-full text-[7px] sm:text-[8px] font-mono font-bold uppercase tracking-wider animate-pulse">REC</span>
                <span className="text-[7px] sm:text-[8px] font-mono text-white bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded-full border border-white/10 truncate max-w-[60%]">{camera.name}</span>
              </div>
              <div className="absolute inset-x-2 sm:inset-x-3 bottom-2 flex items-center justify-between z-10 gap-1">
                <span className="text-[9px] sm:text-[11px] font-mono font-semibold text-white truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{camera.location}</span>
                <button
                  type="button"
                  onClick={() => showToast(`Opening ${camera.name} fullscreen stream...`)}
                  className="grid size-6 sm:size-7 place-items-center rounded-full bg-black/45 backdrop-blur-sm text-white hover:bg-[#0B7A4B] cursor-pointer shrink-0 border border-white/15"
                >
                  <Maximize2 className="size-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM: ACTIVITY LOG + SITE STATISTICS */}
      <section className="grid gap-4 sm:gap-5 lg:grid-cols-2">

        {/* ACTIVITY LOG */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col">
          <h2 className="font-sans text-base sm:text-lg font-extrabold text-[#111111]">Today&apos;s activity log — 26 Jun 2026</h2>

          <div className="mt-4 space-y-4 flex-1">
            {activityLog.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.time} className="flex items-start gap-3">
                  <span className={`grid size-8 place-items-center rounded-lg shrink-0 ${item.bg}`}>
                    <Icon className={`size-4 ${item.color}`} />
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#6B7280] shrink-0 mt-1.5 w-[62px]">{item.time}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-[#111111] leading-snug">{item.title}</p>
                    <p className="text-[11px] text-[#9CA3AF] mt-0.5">{item.where}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => showToast("Opening full activity log...")}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] text-xs font-bold text-[#111111] py-2.5 hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <FileText className="size-3.5 text-[#6B7280]" /> View Full Activity Log
          </button>
        </div>

        {/* SITE STATISTICS */}
        <div className="space-y-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-6 shadow-sm">
            <h2 className="font-sans text-base sm:text-lg font-extrabold text-[#111111]">Site statistics</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
              {siteStats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="border border-[#F3F4F6] bg-[#FAFAF8] rounded-xl p-3.5 sm:p-4">
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 place-items-center rounded-lg bg-[#22C55E]/10 text-[#0B7A4B] shrink-0">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="text-[10px] font-semibold text-[#9CA3AF] leading-tight">{stat.label}</span>
                    </div>
                    <div className="mt-2 text-[24px] sm:text-[28px] font-extrabold text-[#111111] leading-none">{stat.val}</div>
                    <div className="text-[10px] text-[#9CA3AF] mt-1">{stat.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action link rows */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-sm divide-y divide-[#F3F4F6] overflow-hidden">
            {actionLinks.map((link) => {
              const Icon = link.icon;
              return (
                <button
                  key={link.label}
                  onClick={link.onClick}
                  type="button"
                  className="w-full flex items-center gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[#FAFAF8] transition-colors cursor-pointer group"
                >
                  <Icon className="size-4 text-[#6B7280] shrink-0" />
                  <span className="text-[13px] font-semibold text-[#111111] flex-1 truncate">{link.label}</span>
                  <ChevronRight className="size-4 text-[#9CA3AF] group-hover:text-[#0B7A4B] shrink-0 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

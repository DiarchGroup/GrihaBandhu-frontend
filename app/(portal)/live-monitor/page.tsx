import { Suspense } from "react";
import { CameraMatrix } from "@/features/live-monitor/components/camera-matrix";
import { CloudSun, Calendar, ShieldCheck } from "lucide-react";

export default function LiveMonitorPage() {
  return (
    <div className="space-y-5 sm:space-y-6 font-sans pb-8 sm:pb-12 text-[#111111] animate-fadeIn">
      {/* HEADER COMMAND BAR */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-[#E5E7EB] pb-4 sm:pb-6">
        <div>
  <h1 className="font-sans text-[20px] sm:text-[29px] lg:text-[30px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none uppercase">
            Live Moniter
          </h1>
          <p className="mt-2 text-xs sm:text-base text-[#6B7280] leading-relaxed">
            Real-time site telemetry, surveillance streams, and progress tracking.
          </p>
        </div>

        {/* METADATA CORNER widgets */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-[10px] uppercase text-[#6B7280] font-bold">
          <div className="flex items-center gap-1.5 bg-[#FAFAF8] border border-[#E5E7EB] px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl shadow-sm">
            <Calendar className="size-3.5 text-[#0B7A4B]" />
            <span>02 Jul 2026</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#FAFAF8] border border-[#E5E7EB] px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl shadow-sm">
            <CloudSun className="size-3.5 text-[#0B7A4B]" />
            <span>28°C · Ranchi</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#22C55E]/10 border border-[#22C55E]/20 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl text-[#0B7A4B] shadow-sm">
            <ShieldCheck className="size-3.5 shrink-0" />
            <span>Operational</span>
          </div>
        </div>
      </div>

      <Suspense fallback={
        <div className="flex h-[40vh] items-center justify-center text-xs uppercase tracking-widest text-[#6B7280]">
          <span>Syncing surveillance feeds...</span>
        </div>
      }>
        <CameraMatrix />
      </Suspense>
    </div>
  );
}

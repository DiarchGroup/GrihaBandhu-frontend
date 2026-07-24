"use client";

import { useState } from "react";
import {
  Download,
  Eye,
  ArrowRight,
  Loader2,
  Check,
  X,
  AlertCircle,
  Sparkles,
  TrendingUp,
  Camera,
  Box,
  Zap,
  Clock,
  CheckCircle2,
  Circle,
  Cpu,
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { Role } from "@/lib/roles";

// ─── Types ────────────────────────────────────────────────────────────────────
type ProjectSummary = {
  project: {
    id: string;
    customerName: string;
    projectName: string;
    location: string;
    progressPercent: number;
    daysOnSite: number;
    daysRemaining: number;
    amountPaidInr: number;
    totalBudgetInr: number;
    lastUpdatedAt: string;
    alertText: string;
  };
  milestones: Array<{ title: string; date: string; status: string }>;
  team: Array<{ id: string; initials: string; name: string; role: string; phone: string }>;
  metrics: {
    overallProgress: string;
    daysOnSite: string;
    amountPaid: string;
    totalBudget: string;
    catalogSkus: number;
  };
};

async function fetchSummary(): Promise<ProjectSummary> {
  const response = await fetch("/api/dashboard-summary");
  if (!response.ok) throw new Error("Failed to fetch project summary data");
  return response.json();
}

// ─── Circular Progress Ring ───────────────────────────────────────────────────
function Ring({ pct, size = 52, stroke = 4.5, color = "#F3C516" }: { pct: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const circ = r * 2 * Math.PI;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle stroke="#E5E7EB" fill="none" strokeWidth={stroke} r={r} cx={size / 2} cy={size / 2} />
      <circle
        stroke={color}
        fill="none"
        strokeWidth={stroke}
        strokeDasharray={`${circ} ${circ}`}
        style={{ strokeDashoffset: offset, transition: "stroke-dashoffset 0.6s ease" }}
        r={r}
        cx={size / 2}
        cy={size / 2}
        strokeLinecap="round"
      />
    </svg>
  );
}

// ─── Timeline step node ───────────────────────────────────────────────────────
function TimelineStep({ label, date, status, num }: { label: string; date: string; status: "done" | "active" | "upcoming"; num?: number }) {
  return (
    <div className="flex flex-row sm:flex-col items-center gap-3 sm:gap-1.5 sm:min-w-[72px] bg-white sm:bg-transparent">
      <div className={`size-8 rounded-full flex items-center justify-center border-2 text-xs font-bold shrink-0 ${
        status === "done"
          ? "bg-[#111111] border-[#111111] text-white"
          : status === "active"
          ? "bg-white border-[#F3C516] text-[#555555]"
          : "bg-white border-[#E5E7EB] text-[#9CA3AF]"
      }`}>
        {status === "done" ? <Check className="size-3.5" /> : num ?? <Circle className="size-3" />}
      </div>
      <div className="flex flex-col text-left sm:text-center sm:items-center">
        <span className={`text-xs sm:text-[10px] font-semibold leading-tight ${status === "done" ? "text-[#111111]" : status === "active" ? "text-[#555555]" : "text-[#9CA3AF]"}`}>{label}</span>
        <span className={`text-[10px] sm:text-[9px] ${status === "upcoming" ? "text-[#555555]" : "text-[#9CA3AF]"}`}>{date}</span>
      </div>
    </div>
  );
}

// ─── Camera Feed Card ─────────────────────────────────────────────────────────
function CamCard({ label, sublabel, src }: { label: string; sublabel: string; src: string }) {
  return (
    <div className="relative rounded-xl overflow-hidden aspect-video bg-neutral-900 group cursor-pointer">
      <img src={src} alt={label} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute top-2 left-2">
        <span className="text-[8px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded uppercase tracking-wide">{label}</span>
      </div>
      <div className="absolute top-2 right-2">
        <span className="flex items-center gap-1 text-[8px] font-bold text-white bg-[#333333]/90 px-1.5 py-0.5 rounded-full">
          <span className="size-1 bg-white rounded-full animate-pulse" />Live
        </span>
      </div>
      <div className="absolute bottom-2 left-2">
        <span className="text-[9px] font-semibold text-white/80">{sublabel}</span>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function OwnerDashboard({ role = "" }: { role?: Role } = {}) {
  void role; // reserved: adapt view by the caller's org role (from /auth/me)
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: fetchSummary,
    // A failed summary (e.g. an auth 401) won't succeed by retrying — retrying
    // just stacks exponential-backoff delays before the error surfaces, which
    // is what made the dashboard feel slow to fail. Fail fast instead.
    retry: false,
  });
  const [toastText, setToastText] = useState<string | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3000);
  };

  const handleGenerateReport = async () => {
    if (generatingReport) return;
    setGeneratingReport(true);
    showToast("Generating project report...");
    try {
      const [boqRes, monitorRes, paymentsRes] = await Promise.all([
        fetch("/api/boq"),
        fetch("/api/live-monitor"),
        fetch("/api/payments"),
      ]);
      if (!boqRes.ok || !monitorRes.ok || !paymentsRes.ok) throw new Error("Failed to load required project files");
      const boqData = await boqRes.json();
      const monitorData = await monitorRes.json();
      const paymentsData = await paymentsRes.json();
      const { generatePDFReport } = await import("@/lib/client/pdf-generator");
      await generatePDFReport(data!, boqData, monitorData, paymentsData);
      showToast("Report PDF generated successfully!");
    } catch (err: any) {
      showToast("Error generating PDF: " + (err.message || String(err)));
    } finally {
      setGeneratingReport(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-6 animate-spin text-[#111111]" />
          <span className="text-xs text-[#9CA3AF] font-semibold uppercase tracking-widest">Syncing site telemetry...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <AlertCircle className="size-8 text-[#EF4444]" />
        <span className="text-sm text-[#EF4444] font-semibold">Failed to load dashboard</span>
        <button onClick={() => window.location.reload()} className="border border-[#EF4444]/30 px-4 py-2 rounded-xl text-xs font-bold text-[#EF4444] hover:bg-[#EF4444]/5 transition-colors cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const p = data.project;
  const daysTotal = p.daysOnSite + p.daysRemaining;
  const daysPercent = Math.round((p.daysOnSite / daysTotal) * 100);

  const milestoneSteps = [
    { label: "Excavation", date: "12 May", status: "done" as const },
    { label: "Foundation", date: "28 May", status: "done" as const },
    { label: "GF Slab", date: "In Progress", status: "active" as const, num: 1 },
    { label: "1st Floor Slab", date: "Upcoming", status: "upcoming" as const },
    { label: "Brick Work", date: "Upcoming", status: "upcoming" as const },
    { label: "Finishing", date: "Upcoming", status: "upcoming" as const },
    { label: "Handover", date: "Upcoming", status: "upcoming" as const },
  ];

  const materials = [
    { name: "Steel", qty: "12.5 MT", icon: "⚙️", status: "In Stock" },
    { name: "Cement", qty: "320 Bags", icon: "🪨", status: "In Stock" },
    { name: "Bricks", qty: "18,500 Pcs", icon: "🧱", status: "In Stock" },
    { name: "Sand", qty: "24.6 MT", icon: "🏖️", status: "In Stock" },
  ];

  const aiAlerts = [
    { icon: <CheckCircle2 className="size-4 text-[#555555] shrink-0" />, bg: "bg-[#F5F5F5]", title: "No major delays predicted", sub: "Project is on track for current timeline.", time: "10:30 AM" },
    { icon: <TrendingUp className="size-4 text-[#555555] shrink-0" />, bg: "bg-[#F5F5F5]", title: "Material price update", sub: "Steel price increased by 3.2% this week.", time: "Yesterday" },
    { icon: <Cpu className="size-4 text-[#555555] shrink-0" />, bg: "bg-[#F5F5F5]", title: "Site inspection suggested", sub: "AI recommends inspection for Zone B.", time: "2 days ago" },
  ];

  return (
    <div className="space-y-5 pb-8 animate-fadeIn">

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
      {toastText && (
        <div className="fixed top-4 right-4 z-[9999] flex max-w-[340px] items-center gap-3 bg-white text-[#111111] px-4 py-3.5 rounded-2xl border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.10)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#111111]/10 text-[#111111]">
            <Check className="size-3.5" />
          </span>
          <span className="text-sm font-semibold">{toastText}</span>
        </div>
      )}

      {/* ── HERO: Greeting + Villa Render ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Left: Greeting card */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-7 flex flex-col justify-between shadow-sm relative">
          {/* Badge */}
          <div className="absolute top-4 right-4 hidden sm:block">
            <span className="text-[10px] font-bold text-[#6B7280] bg-[#F3F4F6] border border-[#E5E7EB] px-2.5 py-1 rounded-lg uppercase tracking-wider">
              REF: {p.id}
            </span>
          </div>

          {/* Greeting */}
          <div>
            <h1 className="text-[28px] lg:text-[32px] font-extrabold tracking-tight text-[#111111] leading-tight mb-2">
              {getGreeting()}, {data?.project?.customerName ? data.project.customerName.split(" ")[0] : "Ranjan"}
            </h1>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              Let&apos;s build something extraordinary today.<br />
              The current target is casting the GF slab by 15 Jul 2026.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-6">
            <button
              onClick={handleGenerateReport}
              disabled={generatingReport}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B123C] text-white text-[13px] font-semibold px-5 py-2.5 hover:bg-[#3D1A52] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_6px_16px_rgba(43,18,60,0.18)]"
            >
              {generatingReport ? (
                <><Loader2 className="size-4 animate-spin" /> Compiling...</>
              ) : (
                <><Download className="size-4" /> Download Report</>
              )}
            </button>
            <button
              onClick={() => setShowPdfPreview(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[13px] font-semibold text-[#111111] px-5 py-2.5 hover:bg-[#F9FAFB] transition-colors cursor-pointer shadow-sm"
            >
              <Eye className="size-4 text-[#6B7280]" /> Preview Audit
            </button>
          </div>
        </div>

        {/* Right: Villa render image */}
        <div className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-sm min-h-[220px] group bg-neutral-900">
          <img
            src="dashboard-img.png"
            alt="Villa Ranchi Elevation"
            className="absolute inset-0 w-full h-full object-cover object-[center_30%] transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          {/* 3D View badge */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg uppercase tracking-wider">
            3D VIEW <Box className="size-3.5" />
          </div>
          {/* Info overlay */}
          <div className="absolute bottom-3 left-3 text-white">
            <p className="text-sm font-bold leading-tight">Villa Ranchi Elev.</p>
            <p className="text-[10px] text-white/70 mt-0.5">Duplex • 4,250 sq.ft • Ranchi</p>
          </div>
        </div>
      </div>

      {/* ── 4 STAT CARDS ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Progress */}
        <div className="bg-white rounded-[20px] border border-[#E5E7EB] p-3.5 sm:p-4 lg:p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[130px] lg:min-h-[110px]">
          <div>
            <span className="text-[10px] font-bold font-header text-[#7E8B9B] uppercase tracking-widest block mb-2 lg:mb-1.5">Overall Progress</span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <p className="text-[30px] sm:text-[36px] lg:text-[28px] font-header font-bold text-zinc-900 leading-none truncate">{p.progressPercent}%</p>
                <div className="w-[80px] sm:w-[90px] lg:w-[80px] h-[3px] bg-[#E5E7EB] rounded-full overflow-hidden mt-2.5 mb-1.5 lg:mt-1.5 lg:mb-1">
                  <div className="h-full" style={{ backgroundColor: '#F3C516', width: `${p.progressPercent}%` }} />
                </div>
                <p className="text-xs sm:text-[13px] text-[#6B7280] whitespace-nowrap">
                  <span className="font-bold text-[#111111]">↑ 6%</span> this month
                </p>
              </div>
              <div className="relative flex items-center justify-center shrink-0">
                <Ring pct={p.progressPercent} size={58} stroke={4} color="#F3C516" />
                <span className="absolute text-[11px] font-header font-bold" style={{ color: '#F3C516' }}>{p.progressPercent}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Elapsed Time */}
        <div className="bg-white rounded-[20px] border border-[#E5E7EB] p-3.5 sm:p-4 lg:p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[130px] lg:min-h-[110px]">
          <div>
            <span className="text-[10px] font-bold font-header text-[#7E8B9B] uppercase tracking-widest block mb-2 lg:mb-1.5">Elapsed Time</span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <p className="text-[30px] sm:text-[36px] lg:text-[28px] font-header font-bold text-zinc-900 leading-none truncate">{p.daysOnSite}</p>
                <p className="text-[11px] lg:text-[10px] font-header font-bold text-zinc-900 mt-0.5">Days</p>
                <p className="text-xs sm:text-[13px] text-[#6B7280] mt-1 lg:mt-0.5 whitespace-nowrap">
                  <span className="font-bold text-[#111111]">{p.daysRemaining}</span> remaining
                </p>
              </div>
              <div className="flex flex-col gap-1 items-end justify-center min-w-[70px] sm:min-w-[80px] lg:min-w-[65px]">
                <span className="text-xs sm:text-[13px] lg:text-xs font-header font-bold" style={{ color: '#F3C516' }}>{daysPercent}%</span>
                <div className="w-[70px] sm:w-[85px] lg:w-[65px] h-[4px] bg-[#E5E7EB] rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ backgroundColor: '#F3C516', width: `${daysPercent}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Escrow Protected */}
        <div className="bg-white rounded-[20px] border border-[#E5E7EB] p-3.5 sm:p-4 lg:p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[130px] lg:min-h-[110px]">
          <div>
            <span className="text-[10px] font-bold font-header text-[#7E8B9B] uppercase tracking-widest block mb-2 lg:mb-1.5">Escrow Protected</span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <p className="text-[24px] sm:text-[30px] lg:text-[24px] font-header font-bold text-zinc-900 leading-none truncate">₹1.20</p>
                <p className="text-[11px] lg:text-[10px] font-header font-bold text-zinc-900 mt-0.5">Cr</p>
                <div className="w-[80px] sm:w-[90px] lg:w-[80px] h-[3px] bg-[#E5E7EB] rounded-full overflow-hidden mt-2.5 mb-1.5 lg:mt-1.5 lg:mb-1">
                  <div className="h-full" style={{ backgroundColor: '#F3C516', width: "35%" }} />
                </div>
                <p className="text-xs sm:text-[13px] text-[#6B7280] whitespace-nowrap">
                  <span className="font-bold text-[#111111]">35%</span> disbursed
                </p>
              </div>
              <div className="relative flex items-center justify-center shrink-0">
                <Ring pct={35} size={58} stroke={4} color="#F3C516" />
                <span className="absolute text-[11px] font-header font-bold" style={{ color: '#F3C516' }}>35%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Material Reserve */}
        <div className="bg-white rounded-[20px] border border-[#E5E7EB] p-3.5 sm:p-4 lg:p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[130px] lg:min-h-[110px]">
          <div>
            <span className="text-[10px] font-bold font-header text-[#7E8B9B] uppercase tracking-widest block mb-2 lg:mb-1.5">Material Reserve</span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <p className="text-[30px] sm:text-[36px] lg:text-[28px] font-header font-bold text-zinc-900 leading-none truncate">95%</p>
                <p className="text-[11px] lg:text-[10px] font-header font-bold text-zinc-900 mt-0.5">Stock Level</p>
                <p className="text-xs sm:text-[13px] text-[#6B7280] mt-1 lg:mt-0.5 whitespace-nowrap">
                  <span className="font-bold text-[#111111]">₹8.5L</span> in reserve
                </p>
              </div>
              <div className="flex flex-col gap-1 items-end justify-center min-w-[70px] sm:min-w-[80px] lg:min-w-[65px]">
                <span className="text-xs sm:text-[13px] lg:text-xs font-header font-bold" style={{ color: '#F3C516' }}>95%</span>
                <div className="w-[70px] sm:w-[85px] lg:w-[65px] h-[4px] bg-[#E5E7EB] rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ backgroundColor: '#F3C516', width: "95%" }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MIDDLE: Timeline + Live Feed ─────────────────────────────────── */}
      <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-5">

        {/* Construction Timeline */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[16px] lg:text-[18px] font-extrabold text-[#111111]">Construction Timeline</h2>
              <p className="text-xs lg:text-sm text-[#9CA3AF] mt-0.5">Verified site progress, photo logs, and PM milestone approvals.</p>
            </div>
            <Link href="/designs" className="text-xs lg:text-sm font-bold text-[#111111] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0">
              View Full Timeline <ArrowRight className="size-3" />
            </Link>
          </div>

          {/* Timeline steps */}
          <div className="relative">
            {/* Connector line: vertical on mobile, horizontal on sm+ */}
            <div className="absolute top-4 bottom-4 left-4 w-px bg-[#E5E7EB] z-0 sm:hidden" />
            <div className="absolute top-4 left-4 right-4 h-px bg-[#E5E7EB] z-0 hidden sm:block" />
            <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-start sm:justify-between gap-4 sm:gap-1 relative z-10 pb-1">
              {milestoneSteps.map((step, i) => (
                <TimelineStep key={i} {...step} num={step.num} />
              ))}
            </div>
          </div>

          {/* Today's Site Update */}
          <div className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs lg:text-[14px] font-extrabold text-[#111111]">Today&apos;s Site Update</span>
              <span className="flex items-center gap-1 text-[10px] lg:text-[11px] font-bold text-[#555555]">
                <span className="size-1.5 bg-[#555555] rounded-full animate-pulse" />Live
              </span>
            </div>
            <p className="text-xs lg:text-sm text-[#6B7280] mb-3 leading-relaxed">
              GF slab casting is 70% complete. Steel binding and shuttering in progress at Zone B.
            </p>
            <div className="flex items-center gap-2">
              <img src="/images/construction_site.png" alt="Site photo 1" className="size-14 rounded-lg object-cover border border-[#E5E7EB]" />
              <img src="/images/drone_view.png" alt="Site photo 2" className="size-14 rounded-lg object-cover border border-[#E5E7EB]" />
              <div className="size-14 rounded-lg bg-[#111111] flex items-center justify-center text-white text-[10px] font-bold border border-[#E5E7EB] cursor-pointer hover:bg-[#1A1A1A] transition-colors">
                +24<br />
                <span className="text-[8px] font-medium opacity-70">More</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Site Feed */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <h2 className="text-[16px] lg:text-[18px] font-extrabold text-[#111111]">Live Site Feed</h2>
            <Link href="/live-monitor" className="text-xs lg:text-sm font-bold text-[#111111] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0">
              View All Cameras <ArrowRight className="size-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <CamCard label="CAM 01" sublabel="Entrance View" src="/images/construction_site.png" />
            <CamCard label="CAM 02" sublabel="Slab Area" src="/images/drone_view.png" />
            <CamCard label="CAM 03" sublabel="Material Yard" src="/images/construction_site.png" />
            <CamCard label="DRONE VIEW" sublabel="Aerial Progress" src="/images/drone_view.png" />
          </div>
        </div>
      </div>

      {/* ── BOTTOM STRIP: Escrow + Materials + AI Alerts ─────────────────── */}
      <div className="grid lg:grid-cols-3 gap-5">

        {/* Escrow & Payments */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] lg:text-[18px] font-extrabold text-[#111111]">Escrow &amp; Payments</h3>
            <Link href="/payments" className="text-xs lg:text-sm font-bold text-[#111111] hover:underline flex items-center gap-1">
              View All <ArrowRight className="size-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-semibold uppercase tracking-wider">Total Escrow</p>
              <p className="text-[14px] lg:text-[16px] font-extrabold text-[#111111]">₹1.20 Cr</p>
            </div>
            <div>
              <p className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-semibold uppercase tracking-wider">Disbursed</p>
              <p className="text-[14px] lg:text-[16px] font-extrabold text-[#111111]">₹42.00 L <span className="text-[11px] lg:text-xs text-[#9CA3AF] font-medium">(35%)</span></p>
            </div>
            <div>
              <p className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-semibold uppercase tracking-wider">Next Milestone</p>
              <p className="text-[14px] lg:text-[16px] font-extrabold text-[#111111]">₹18.50 L</p>
            </div>
            <div>
              <p className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-semibold uppercase tracking-wider">Due On</p>
              <p className="text-[14px] lg:text-[16px] font-extrabold text-[#111111]">15 Jul 2026</p>
            </div>
          </div>
          {/* Progress bar */}
          <div className="h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
            <div className="h-full bg-[#111111] rounded-full" style={{ width: "35%" }} />
          </div>
          <p className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-medium">Secured by bank guarantee • 100% transparent</p>
        </div>

        {/* Material Reserve */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] lg:text-[18px] font-extrabold text-[#111111]">Material Reserve</h3>
            <Link href="/materials" className="text-xs lg:text-sm font-bold text-[#111111] hover:underline flex items-center gap-1">
              View All <ArrowRight className="size-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {materials.map((m) => (
              <div key={m.name} className="flex items-center gap-2.5 p-2.5 bg-[#F9FAFB] rounded-xl border border-[#F3F4F6]">
                <span className="text-xl shrink-0">{m.icon}</span>
                <div>
                  <p className="text-xs lg:text-sm font-bold text-[#111111]">{m.name}</p>
                  <p className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-medium mt-0.5">{m.qty}</p>
                  <span className="text-[9px] lg:text-[10px] font-bold text-[#555555] mt-0.5 block">{m.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Alerts & Insights */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] lg:text-[18px] font-extrabold text-[#111111]">AI Alerts &amp; Insights</h3>
            <button className="text-xs lg:text-sm font-bold text-[#111111] hover:underline flex items-center gap-1">
              View All <ArrowRight className="size-3" />
            </button>
          </div>
          <div className="space-y-2.5">
            {aiAlerts.map((alert, i) => (
              <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${alert.bg}`}>
                <div className="mt-0.5 shrink-0">{alert.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs lg:text-sm font-bold text-[#111111] leading-tight">{alert.title}</p>
                  <p className="text-[11px] lg:text-xs text-[#6B7280] mt-1 leading-snug">{alert.sub}</p>
                </div>
                <span className="text-[10px] lg:text-[11px] text-[#9CA3AF] font-medium whitespace-nowrap shrink-0">{alert.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── PDF PREVIEW MODAL ─────────────────────────────────────────────── */}
      {showPdfPreview && (
        <div className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white w-full max-w-3xl h-[88vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl border border-[#E5E7EB]">
            <div className="bg-white border-b border-[#E5E7EB] px-6 py-4 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-sm font-bold text-[#111111] uppercase tracking-wide">Audit Preview</h3>
                <p className="text-[10px] text-[#9CA3AF] mt-0.5 font-mono">ProjectReport_{p.projectName.replace(/\s+/g, "")}.pdf</p>
              </div>
              <button
                onClick={() => setShowPdfPreview(false)}
                className="size-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111111] bg-white hover:bg-[#F9FAFB] cursor-pointer transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center bg-neutral-100 gap-6">
              <div className="w-[595px] max-w-full bg-white shadow-lg shrink-0 rounded border border-neutral-200 p-16 flex flex-col justify-between font-sans text-[#111111] select-none relative min-h-[400px]">
                <div className="absolute top-0 left-0 w-2.5 h-full bg-[#111111]" />
                <div>
                  <div className="font-bold text-xl tracking-tight text-[#111111]">GRIHABANDHU</div>
                  <div className="text-[7px] text-[#9CA3AF] font-mono tracking-widest mt-1">CONSTRUCTION OPERATING SYSTEM</div>
                  <div className="mt-16">
                    <h1 className="text-3xl font-extrabold tracking-tight uppercase text-[#111111]">PROJECT STATUS</h1>
                    <h1 className="text-3xl font-extrabold tracking-tight mt-1 text-[#111111] uppercase">AUDIT REPORT</h1>
                    <div className="h-px bg-neutral-100 w-full mt-4" />
                    <p className="text-xs text-[#9CA3AF] mt-3 leading-relaxed">
                      Comprehensive Site Inspections, Timeline Analytics, Financial Balances, and AI Resource Optimizations.
                    </p>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold border-b border-neutral-100 pb-1 uppercase text-[#9CA3AF]">Project Parameters</h4>
                  <table className="w-full text-[9px] mt-2 border-collapse">
                    <tbody>
                      <tr className="border-b border-neutral-100"><td className="py-1 font-bold text-[#9CA3AF]">Project Name</td><td className="py-1 text-[#111111]">{p.projectName}</td></tr>
                      <tr className="border-b border-neutral-100"><td className="py-1 font-bold text-[#9CA3AF]">Reference ID</td><td className="py-1 text-[#111111]">{p.id}</td></tr>
                      <tr className="border-b border-neutral-100"><td className="py-1 font-bold text-[#9CA3AF]">Client Name</td><td className="py-1 text-[#111111]">{p.customerName}</td></tr>
                      <tr className="border-b border-neutral-100"><td className="py-1 font-bold text-[#9CA3AF]">Location</td><td className="py-1 text-[#111111]">{p.location}</td></tr>
                      <tr><td className="py-1 font-bold text-[#9CA3AF]">Overall Progress</td><td className="py-1 text-[#111111] font-bold">{p.progressPercent}% Certified Complete</td></tr>
                    </tbody>
                  </table>
                </div>
                <div className="text-[7px] text-neutral-300 font-mono tracking-widest mt-8">CONFIDENTIAL CLIENT ACCESS ONLY // ISSUED BY DIARCH GROUP</div>
              </div>
            </div>
            <div className="bg-white border-t border-[#E5E7EB] px-6 py-4 flex justify-end gap-3 shrink-0">
              <button
                onClick={() => setShowPdfPreview(false)}
                className="px-4 py-2.5 text-xs font-bold text-[#6B7280] hover:text-[#111111] hover:bg-[#F9FAFB] rounded-xl border border-[#E5E7EB] transition-colors cursor-pointer"
              >
                Close Preview
              </button>
              <button
                onClick={async () => { setShowPdfPreview(false); await handleGenerateReport(); }}
                className="px-5 py-2.5 bg-[#111111] hover:bg-[#1A1A1A] text-xs font-bold text-white rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Download className="size-3.5" /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

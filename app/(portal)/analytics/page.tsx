"use client";
import { useState } from "react";
import { TrendingUp, DollarSign, Calendar, Clock, ArrowUpRight, ArrowDownRight, ShieldCheck, Check, RefreshCw, FileText,Boxes, Users
} from "lucide-react";

export default function AnalyticsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"cost" | "timeline" | "materials">("cost");

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3000);
  };

  return (
    <div className="space-y-8 font-sans pb-12 text-[#111111] animate-fadeIn">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-6 right-6 z-[9999] flex max-w-[360px] items-center gap-3 bg-white text-[#111111] px-5 py-4 rounded-[16px] border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.08)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#22C55E]/10 text-[#22C55E]">
            <Check className="size-3.5" />
          </span>
          <span className="font-inter text-sm font-semibold">{toastText}</span>
        </div>
      )}

      {/* HEADER COMMAND BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#D6A34A]/10 px-2.5 py-0.5 rounded-full border border-[#D6A34A]/20 uppercase tracking-widest">
            PROJECT METRICS & PROJECTIONS
          </span>
          <h1 className="mt-2 text-[48px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none">Project Analytics</h1>
          <p className="mt-2 text-base text-[#6B7280]">
            Track construction S-curves, material price fluctuations, daily workforce logs, and project balance sheets.
          </p>
        </div>

        {/* METADATA CORNER widgets */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase text-[#6B7280] font-bold">
          <div className="flex items-center gap-1.5 bg-[#FAFAF8] border border-[#E5E7EB] px-3.5 py-2.5 rounded-[16px] shadow-sm">
            <Calendar className="size-3.5 text-[#D6A34A]" />
            <span>02 Jul 2026</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#22C55E]/10 border border-[#22C55E]/20 px-3.5 py-2.5 rounded-[16px] text-[#22C55E] shadow-sm">
            <ShieldCheck className="size-3.5 text-[#22C55E] shrink-0" />
            <span>Real-time Sync</span>
          </div>
        </div>
      </div>

      {/* SEGMENTED TABS */}
      <div className="flex justify-between items-center bg-white border border-[#E5E7EB] rounded-[20px] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
        <div className="inline-flex items-center gap-1 bg-[#FAFAF8] border border-[#E5E7EB] rounded-xl p-1">
          {[
            { id: "cost", label: "Financial Status" },
            { id: "timeline", label: "Timeline S-Curve" },
            { id: "materials", label: "Material Inflation" }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-[10px] font-bold font-inter cursor-pointer transition-all whitespace-nowrap uppercase tracking-wider ${
                activeTab === tab.id 
                  ? "bg-[#111111] text-white shadow-sm" 
                  : "text-[#6B7280] hover:text-[#111111]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button 
          onClick={() => showToast("Recalculating curves... all balances synced.")}
          className="p-3 border border-[#E5E7EB] hover:bg-neutral-50 rounded-xl transition-all cursor-pointer shadow-sm text-neutral-600 hover:text-black"
        >
          <RefreshCw className="size-3.5" />
        </button>
      </div>

      {/* CONDITIONAL CONTENT VIEWPORTS */}
      {activeTab === "cost" && (
        <div className="space-y-8 animate-fadeIn">
          {/* Top card */}
          <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Contract Total", value: "₹1.20 Cr", sub: "Approved budget", color: "text-[#111111]" },
              { label: "Actual Cost (ACWP)", value: "₹42.0L", sub: "35% of total", color: "text-[#D6A34A]" },
              { label: "Planned Value (PV)", value: "₹38.5L", sub: "Ahead of plan", color: "text-neutral-700" },
              { label: "Cost Variance (CV)", value: "+₹3.5L", sub: "Under budget", color: "text-[#22C55E]" }
            ].map((c) => (
              <div key={c.label} className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
                <span className="text-[#6B7280] block font-bold text-[9px] uppercase tracking-wider">{c.label}</span>
                <strong className={`text-2xl block mt-1.5 font-sans font-extrabold ${c.color}`}>{c.value}</strong>
                <span className="text-[10px] font-mono text-[#6B7280] block mt-1">{c.sub}</span>
              </div>
            ))}
          </div>

          {/* Detailed breakdown list */}
          <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
            <h3 className="font-sans text-base font-bold text-[#111111] border-b border-[#E5E7EB] pb-3 mb-6">
              Budget Category Spent Audit
            </h3>
            
            <div className="space-y-6">
              {[
                { name: "Structural Materials", budget: 3840000, actual: 3600000, percentage: 93 },
                { name: "Flooring and tiling", budget: 1440000, actual: 200000, percentage: 13 },
                { name: "Sanitary and plumbing", budget: 1150000, actual: 400000, percentage: 34 },
                { name: "Electrical and wiring", budget: 960000, actual: 0, percentage: 0 },
                { name: "Modular kitchen", budget: 760000, actual: 0, percentage: 0 },
                { name: "Paint and finishes", budget: 1330000, actual: 0, percentage: 0 },
              ].map((row) => (
                <div key={row.name} className="space-y-2 text-xs font-inter">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-bold text-[#111111]">{row.name}</span>
                      <span className="text-[#6B7280] ml-2 font-mono">({row.percentage}% spent)</span>
                    </div>
                    <div className="font-mono text-right">
                      <span className="text-[#111111] font-bold">₹{(row.actual / 100000).toFixed(1)}L</span>
                      <span className="text-[#6B7280] mx-1">/</span>
                      <span className="text-[#6B7280]">₹{(row.budget / 100000).toFixed(1)}L</span>
                    </div>
                  </div>

                  <div className="h-2 w-full bg-[#FAFAF8] rounded-full overflow-hidden border border-neutral-100 relative">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${row.percentage > 90 ? "bg-[#D6A34A]" : "bg-[#111111]"}`} 
                      style={{ width: `${row.percentage}%` }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-6 animate-fadeIn">
          <div>
            <h3 className="font-sans text-base font-bold text-[#111111]">Construction S-Curve (Progress Tracker)</h3>
            <p className="text-xs text-[#6B7280] font-inter mt-1">Planned cumulative value (PV) vs Actual cumulative progress (EV) over the project lifespans.</p>
          </div>

          {/* SVG S-CURVE GRAPH */}
          <div className="w-full aspect-[21/9] border border-[#E5E7EB] rounded-[20px] bg-[#FAFAF8] p-6 flex flex-col justify-between relative overflow-hidden">
            {/* Grid Lines */}
            <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none">
              <div className="border-b border-black/[0.03] w-full h-0" />
              <div className="border-b border-black/[0.03] w-full h-0" />
              <div className="border-b border-black/[0.03] w-full h-0" />
              <div className="border-b border-black/[0.03] w-full h-0" />
            </div>

            {/* SVG Visual */}
            <div className="flex-1 w-full relative min-h-[150px]">
              <svg className="w-full h-full" viewBox="0 0 600 150" preserveAspectRatio="none">
                {/* Planned Value Curve (Muted dashed line) */}
                <path 
                  d="M 0 140 Q 150 120, 300 75 T 600 10" 
                  fill="none" 
                  stroke="#E5E7EB" 
                  strokeWidth="2" 
                  strokeDasharray="4 4"
                />
                
                {/* Actual Earned Value S-Curve (Solid Gold/Black gradient overlay) */}
                <path 
                  d="M 0 140 Q 150 135, 300 80 T 450 42" 
                  fill="none" 
                  stroke="#D6A34A" 
                  strokeWidth="3.5" 
                  strokeLinecap="round"
                />

                {/* Shading under actual EV */}
                <path 
                  d="M 0 140 Q 150 135, 300 80 T 450 42 L 450 150 L 0 150 Z" 
                  fill="url(#gold-grad)" 
                  className="opacity-5"
                />

                {/* SVG Gradients */}
                <defs>
                  <linearGradient id="gold-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#D6A34A" />
                    <stop offset="100%" stopColor="#ffffff" />
                  </linearGradient>
                </defs>

                {/* Pulsing point on current day */}
                <circle cx="450" cy="42" r="5.5" fill="#D6A34A" stroke="white" strokeWidth="2" />
              </svg>

              {/* Tooltip Hover Overlay */}
              <div className="absolute top-2 left-[73%] -translate-x-1/2 bg-[#111111] text-white font-mono text-[8px] font-bold p-2.5 rounded-xl border border-white/10 shadow-lg pointer-events-none flex flex-col gap-1 uppercase tracking-wider">
                <span>02 Jul (Today)</span>
                <span className="text-[#D6A34A]">EV: 42% Certified</span>
                <span className="text-neutral-400">PV: 39% Planned</span>
              </div>
            </div>

            {/* Bottom labels */}
            <div className="flex justify-between font-mono text-[9px] font-bold uppercase text-[#6B7280] pt-4 border-t border-black/[0.04] relative z-10">
              <span>May 2026 (Start)</span>
              <span>Jun 2026</span>
              <span className="text-[#D6A34A]">Jul 2026 (Active)</span>
              <span>Aug 2026</span>
              <span>Sep 2026</span>
              <span>Oct 2026 (Target)</span>
            </div>
          </div>

          {/* Labor workforce charts */}
          <div className="grid gap-6 md:grid-cols-2 pt-4">
            <div className="border border-[#E5E7EB] rounded-xl p-5 bg-white space-y-4">
              <span className="text-[10px] font-mono font-bold text-[#6B7280] uppercase tracking-wider block">Daily Crew Size (Last 7 Days)</span>
              <div className="h-28 flex items-end justify-between gap-1.5 pt-3">
                {[
                  { day: "M", count: 12, height: "70%" },
                  { day: "T", count: 14, height: "82%" },
                  { day: "W", count: 15, height: "88%" },
                  { day: "T", count: 14, height: "82%" },
                  { day: "F", count: 8, height: "47%" },
                  { day: "S", count: 10, height: "58%" },
                  { day: "S", count: 0, height: "0%" }
                ].map((col, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-[#FAFAF8] border border-neutral-100 rounded-lg h-20 flex items-end relative overflow-hidden group">
                      <div className="w-full bg-[#111111] group-hover:bg-[#D6A34A] transition-colors" style={{ height: col.height }} />
                      {col.count > 0 && (
                        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] font-mono font-bold text-neutral-400 group-hover:text-black">{col.count}</span>
                      )}
                    </div>
                    <span className="font-mono text-[9px] font-bold text-[#6B7280]">{col.day}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#E5E7EB] rounded-xl p-5 bg-white flex flex-col justify-between">
              <span className="text-[10px] font-mono font-bold text-[#6B7280] uppercase tracking-wider block">Timeline Health Metrics</span>
              
              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center text-xs font-inter">
                  <span className="text-[#6B7280]">Schedule Variance (SV)</span>
                  <span className="font-bold text-[#22C55E] font-mono">+4.2 Days (Ahead)</span>
                </div>
                <div className="flex justify-between items-center text-xs font-inter">
                  <span className="text-[#6B7280]">Schedule Performance Index (SPI)</span>
                  <span className="font-bold text-[#111111] font-mono">1.08</span>
                </div>
                <div className="flex justify-between items-center text-xs font-inter">
                  <span className="text-[#6B7280]">Critical Path Health</span>
                  <span className="font-bold text-[#22C55E] uppercase text-[9px] font-mono bg-[#22C55E]/10 border border-[#22C55E]/20 px-2 py-0.5 rounded-full">Optimal</span>
                </div>
              </div>

              <div className="border-t border-neutral-100 pt-4 mt-4">
                <p className="text-[10px] text-[#6B7280] font-inter leading-relaxed">
                  📢 <span className="font-bold">AI Prediction:</span> Concrete casting on Thursday is fully optimized with 92% confidence based on local meteorological feeds.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "materials" && (
        <div className="bg-white border border-[#E5E7EB] rounded-[20px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-6 animate-fadeIn">
          <div>
            <h3 className="font-sans text-base font-bold text-[#111111]">Material Inflation & Market Projections</h3>
            <p className="text-xs text-[#6B7280] font-inter mt-1">Real-time local market indicators for procurement and price locks.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              { name: "OPC 53 Cement", price: "₹420 / bag", trend: "+4.2%", up: true, indicator: "Refining limits, high regional demand" },
              { name: "Fe 550 Steel", price: "₹65,000 / ton", trend: "-2.1%", up: false, indicator: "Improved bulk import rates" },
              { name: "River Sand", price: "₹54 / cft", trend: "+1.0%", up: true, indicator: "Monsoon supply limits approaching" }
            ].map((m) => (
              <div key={m.name} className="border border-[#E5E7EB] rounded-xl p-5 bg-[#FAFAF8] space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-mono font-bold text-[#6B7280] uppercase tracking-wider block">{m.name}</span>
                  <span className={`inline-flex items-center gap-0.5 text-[9px] font-bold font-mono px-2 py-0.5 rounded-full border ${
                    m.up 
                      ? "bg-red-500/10 border-red-500/20 text-red-600" 
                      : "bg-[#22C55E]/10 border-[#22C55E]/20 text-[#22C55E]"
                  }`}>
                    {m.up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                    {m.trend}
                  </span>
                </div>

                <div className="space-y-1">
                  <strong className="text-xl font-mono font-extrabold text-[#111111] block">{m.price}</strong>
                  <span className="text-[9px] text-[#6B7280] block font-inter leading-relaxed">{m.indicator}</span>
                </div>

                <div className="pt-2">
                  <button 
                    onClick={() => showToast(`Lock request sent for ${m.name} quantity.`)}
                    className="w-full text-center py-2 border border-[#E5E7EB] hover:bg-neutral-100 rounded-lg text-[9px] font-bold font-inter cursor-pointer transition-colors uppercase tracking-wider text-[#111111]"
                  >
                    Lock Current Price
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#D6A34A]/5 rounded-[16px] border border-[#D6A34A]/10 p-5 text-xs font-inter leading-relaxed flex items-start gap-4">
            <span className="text-xl leading-none">💡</span>
            <div className="space-y-1">
              <h4 className="font-bold text-[#D6A34A]">AI Lock recommendation</h4>
              <p className="text-[#6B7280]">
                We expect river sand prices to surge +12% during the upcoming monsoon season. We advise lock-ins on your remaining 1,200 cft sand allocation in the next 10 days.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

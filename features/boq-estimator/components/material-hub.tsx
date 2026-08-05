"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Search, SlidersHorizontal, Download, Headphones, ShieldCheck, Tag, Truck, BadgeCheck,
  ChevronDown, ChevronRight, Boxes, Grid3x3, ShowerHead, PaintRoller, Sparkles, Star,
  CheckCircle2, TrendingUp, Clock, Loader2, Mic, Command, Plus, Heart, Scale, MessageSquare,
  AlertCircle, ArrowUpRight, BarChart3, PieChart, Bell, FileText, CheckCircle, CircleDashed,
  TrendingDown, Box, Users, History, Activity, Zap, ShieldAlert
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── SVG Sparkline Component ───────────────────────────────────────────────
function Sparkline({ data, color = "#2B0A45", trend = "up" }: { data: number[]; color?: string; trend?: "up" | "down" | "neutral" }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data
    .map((val, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 30 - ((val - min) / range) * 24;
      return `${x},${y}`;
    }).join(" ");

  return (
    <svg width="100%" height="30" className="overflow-visible opacity-80" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`gradient-${trend}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
      <polygon fill={`url(#gradient-${trend})`} points={`0,30 ${points} 100,30`} />
    </svg>
  );
}

// ─── Data & Constants ──────────────────────────────────────────────────────
const categories = ["All", "Cement", "Steel", "Aggregate", "Paint", "Electrical", "Finishing"] as const;

const kpiData = [
  { label: "Verified Materials", value: "--", icon: Box },
  { label: "Estimated Budget", value: "--", icon: PieChart },
  { label: "Departments", value: "--", icon: Boxes },
  { label: "Inventory Health", value: "--", icon: Activity },
  { label: "Live Suppliers", value: "--", icon: Users },
];

const statusChips = [
  { label: "Verified Suppliers", color: "bg-purple-500", text: "text-purple-700" },
  { label: "Live Pricing", color: "bg-purple-600", text: "text-purple-800" },
  { label: "Budget Tracking", color: "bg-[#2B0A45]", text: "text-[#2B0A45]" },
  { label: "AI Optimized", color: "bg-[#D4A34A]", text: "text-[#D4A34A]" },
];

const cardExtras: Record<string, any> = {
  "opc 53 grade cement": { stars: 5, badge: "Verified", supplier: "UltraTech Cement", eta: "4 hrs", stock: "1,200 bags", quality: "ISI Certified", trend: "up", change: "+1.2%", sparkline: [415, 420, 418, 425, 430, 425] },
  "tmt fe 550 steel": { stars: 4, badge: "Trending", supplier: "Tata Tiscon", eta: "6 hrs", stock: "18 Tons", quality: "BIS Approved", trend: "down", change: "-0.8%", sparkline: [68, 67, 65, 62, 64, 63] },
  "river sand aggregate": { stars: 4, badge: "Eco Certified", supplier: "Ranchi Mining Co", eta: "2 hrs", stock: "250 Brass", quality: "Clean Audited", trend: "up", change: "+2.5%", sparkline: [305, 308, 315, 320, 310, 318] },
  "emulsion wall paint": { stars: 5, badge: "AI Recommended", supplier: "Asian Paints", eta: "24 hrs", stock: "450 Liters", quality: "Low VOC", trend: "neutral", change: "0.0%", sparkline: [290, 290, 290, 290, 290, 290] },
  "aac blocks": { stars: 5, badge: "Eco Certified", supplier: "Biltech Blocks", eta: "Today", stock: "4,500 units", quality: "GreenGuard Gold", trend: "down", change: "-1.5%", sparkline: [75, 74, 73, 71, 70, 69] }
};

export function MaterialHub() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryParam = searchParams.get("category");
  const activeCategory = categories.find((c) => c.toLowerCase() === categoryParam?.toLowerCase()) || "All";

  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({ "Structural materials": true });

  useEffect(() => {
    let active = true;
    setLoading(true);
    const queryCategory = activeCategory === "All" ? "all" : activeCategory.toLowerCase();
    fetch(`/api/materials?category=${queryCategory}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.materials) setMaterials(data.materials);
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [activeCategory]);

  const handleCategoryChange = (cat: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") params.delete("category");
    else params.set("category", cat.toLowerCase());
    router.push(`${pathname}?${params.toString()}`);
  };

  const toggleDept = (title: string) => setExpandedDepts(prev => ({ ...prev, [title]: !prev[title] }));

  return (
    <div className="min-h-screen bg-[#FCFAF6] p-4 md:p-8 space-y-10 font-sans text-[#0D0B0E] selection:bg-[#2B0A45] selection:text-[#D4A34A] rounded-[32px] border border-[#ECE6DD]">
      
      {/* ── 1. HERO SECTION: Command Center ───────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row gap-8 justify-between items-start pt-4">
        {/* Left */}
        <div className="space-y-4 max-w-xl">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-[10px] font-bold tracking-[0.2em] text-[#8F8A94] uppercase">Procurement Workspace</span>
            </div>
            <h1 className="font-serif text-[48px] md:text-[64px] tracking-[-0.04em] leading-[0.9] text-[#0D0B0E]">
              Material Hub
            </h1>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2">
            <div>
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Project Name</p>
              <p className="font-medium text-[14px]">Villa Patna Phase 1</p>
            </div>
            <div>
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Project ID</p>
              <p className="font-mono font-medium text-[14px]">GRB-2026</p>
            </div>
            <div>
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Current Stage</p>
              <p className="font-medium text-[14px]">Superstructure</p>
            </div>
            <div>
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Last Sync</p>
              <p className="font-medium text-[14px] flex items-center gap-1.5"><Clock className="size-3.5" /> Just now</p>
            </div>
          </div>
        </div>

        {/* Right: Floating KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 w-full lg:w-auto">
          {kpiData.map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <div key={idx} className="bg-white/60 backdrop-blur-xl border border-[#ECE6DD] p-4 rounded-[20px] shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_30px_rgba(43,10,69,0.06)] hover:-translate-y-1 transition-all duration-400 group">
                <div className="flex items-center gap-2 mb-2">
                  <span className="grid size-7 place-items-center rounded-full bg-[#FCFAF6] text-[#2B0A45] group-hover:bg-[#2B0A45] group-hover:text-white transition-colors">
                    <Icon className="size-3.5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">{kpi.label}</span>
                </div>
                <p className="font-serif text-[24px] tracking-[-0.02em] text-[#0D0B0E]">{kpi.value}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Status Chips */}
      <div className="flex flex-wrap items-center gap-2.5 pb-6 border-b border-[#ECE6DD]">
        {statusChips.map((chip, idx) => (
          <div key={idx} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#ECE6DD] rounded-full shadow-sm hover:shadow-md transition-shadow group cursor-default">
            <span className={cn("relative flex size-2")}><span className={cn("absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping", chip.color)}></span><span className={cn("relative inline-flex rounded-full size-2", chip.color)}></span></span>
            <span className={cn("text-[11px] font-bold font-sans tracking-wide", chip.text)}>{chip.label}</span>
          </div>
        ))}
      </div>

      {/* ── 2. PREMIUM COMMAND BAR ────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row items-center gap-4 sticky top-4 z-20">
        {/* Search */}
        <div className="relative flex-1 w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4.5 text-[#8F8A94] group-focus-within:text-[#2B0A45] transition-colors" />
          <input
            type="text"
            placeholder="Search materials, suppliers, or categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-12 pl-11 pr-24 rounded-full bg-white/80 backdrop-blur-md border border-[#ECE6DD] text-[13px] font-medium text-[#0D0B0E] placeholder:text-[#A8A3AD] focus:outline-none focus:ring-2 focus:ring-[#2B0A45]/10 focus:border-[#2B0A45] shadow-sm transition-all"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <button className="grid size-8 place-items-center rounded-full text-[#8F8A94] hover:bg-zinc-100 transition-colors"><Mic className="size-4" /></button>
            <div className="hidden sm:flex items-center justify-center h-6 px-2 rounded-md bg-zinc-100 text-[#8F8A94] text-[10px] font-bold gap-0.5 font-mono"><Command className="size-3" /> K</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0 no-scrollbar">
          {["Department", "Supplier", "Availability", "Price Range"].map(label => (
            <button key={label} className="h-12 px-4 rounded-full bg-white/80 backdrop-blur-md border border-[#ECE6DD] text-[12px] font-bold text-[#65606B] hover:text-[#0D0B0E] hover:bg-white hover:border-[#D0C9D6] transition-all flex items-center gap-1.5 whitespace-nowrap shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0">
              {label} <ChevronDown className="size-3.5 opacity-50" />
            </button>
          ))}
          <button className="h-12 px-4 rounded-full bg-[#2B0A45] text-white text-[12px] font-bold hover:bg-[#3d0f61] transition-all flex items-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 shrink-0">
            <SlidersHorizontal className="size-3.5" /> Filter
          </button>
        </div>
      </div>

      {/* ── 3. MAIN WORKSPACE (Grid Layout) ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8">
        
        {/* LEFT: Catalog */}
        <div className="space-y-6">
          {/* Segmented Control Categories */}
          <div className="flex items-center gap-1.5 p-1.5 bg-white border border-[#ECE6DD] rounded-full w-max shadow-sm overflow-x-auto max-w-full">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={cn(
                  "px-5 py-2 rounded-full text-[13px] font-bold transition-all duration-300 relative",
                  activeCategory === cat ? "text-white bg-[#2B0A45] shadow-md scale-[1.02]" : "text-[#65606B] hover:text-[#0D0B0E] hover:bg-zinc-50"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full py-20 flex flex-col items-center justify-center">
                <Loader2 className="size-8 text-[#2B0A45] animate-spin mb-4" />
                <p className="text-[#8F8A94] text-xs font-mono uppercase tracking-widest">Loading Catalog...</p>
              </div>
            ) : materials.length === 0 ? (
              <div className="col-span-full py-20 text-center text-[#8F8A94] text-sm font-medium border border-dashed border-[#D0C9D6] rounded-[32px]">
                No materials match your criteria.
              </div>
            ) : (
              materials.filter(m => !searchQuery || m.name.toLowerCase().includes(searchQuery.toLowerCase())).map(m => {
                const info = cardExtras[m.name.toLowerCase()] || cardExtras["opc 53 grade cement"];
                return (
                  <div key={m.id} className="group bg-white rounded-[28px] border border-[#ECE6DD] p-3 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_60px_rgba(43,10,69,0.08)] hover:border-[#D0C9D6] transition-all duration-500 ease-out flex flex-col hover:-translate-y-1.5 relative overflow-hidden">
                    
                    {/* Top Thumbnail */}
                    <div className="relative w-full aspect-[16/9] rounded-[20px] bg-zinc-100 overflow-hidden mb-4 isolate">
                      <img src="dashboard-img.webp" alt={m.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[1200ms] ease-out" />
                      <div className="absolute inset-0 bg-black/5 group-hover:bg-black/20 transition-colors duration-500" />
                      
                      {/* Floating Badge */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className={cn(
                          "px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest rounded-full backdrop-blur-md shadow-sm border",
                          info.badge === "Verified" ? "bg-purple-500/80 text-white border-purple-400" :
                          info.badge === "Eco Certified" ? "bg-purple-600/80 text-white border-purple-500" :
                          info.badge === "Best Price" ? "bg-[#D4A34A]/80 text-white border-[#D4A34A]" :
                          "bg-purple-500/80 text-white border-purple-400"
                        )}>
                          {info.badge}
                        </span>
                      </div>

                      {/* Hover Actions (Compare / Quick View) */}
                      <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                        <button className="size-10 rounded-full bg-white/90 backdrop-blur-md text-[#2B0A45] hover:scale-110 transition-transform grid place-items-center shadow-lg"><Search className="size-4" /></button>
                        <button className="size-10 rounded-full bg-white/90 backdrop-blur-md text-[#2B0A45] hover:scale-110 transition-transform grid place-items-center shadow-lg"><Scale className="size-4" /></button>
                        <button className="size-10 rounded-full bg-white/90 backdrop-blur-md text-[#2B0A45] hover:scale-110 transition-transform grid place-items-center shadow-lg"><Heart className="size-4" /></button>
                      </div>
                    </div>

                    {/* Middle Info */}
                    <div className="px-2 flex-1 flex flex-col">
                      <div className="flex items-center gap-1 mb-1.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={cn("size-3", i < info.stars ? "text-[#D4A34A] fill-[#D4A34A]" : "text-zinc-200")} />
                        ))}
                      </div>
                      <h3 className="font-serif text-[20px] leading-tight tracking-[-0.02em] text-[#0D0B0E] mb-1 line-clamp-1">{m.name}</h3>
                      <p className="text-[12px] text-[#8F8A94] font-medium mb-4 uppercase tracking-wider">{m.category}</p>

                      <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-[11.5px] mb-4">
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#A8A3AD]">Supplier</p>
                          <p className="font-medium text-[#0D0B0E] truncate">{info.supplier}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#A8A3AD]">Lead Time</p>
                          <p className="font-medium text-[#0D0B0E]">{info.eta}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#A8A3AD]">Stock</p>
                          <p className="font-medium text-[#0D0B0E]">{info.stock}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-[#A8A3AD]">Quality</p>
                          <p className="font-medium text-[#0D0B0E] truncate">{info.quality}</p>
                        </div>
                      </div>

                      {/* Bottom Live Pricing */}
                      <div className="mt-auto pt-4 border-t border-[#ECE6DD]">
                        <div className="flex items-end justify-between mb-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-0.5">Live Price</p>
                            <div className="flex items-baseline gap-1">
                              <span className="font-serif text-[26px] tracking-tight text-[#0D0B0E] leading-none group-hover:text-[#2B0A45] transition-colors">₹{m.rateInr}</span>
                              <span className="text-[12px] text-[#8F8A94]">/{m.unit}</span>
                            </div>
                          </div>
                          <div className="w-[60px] text-right">
                            <span className={cn("text-[10px] font-bold block mb-1", info.trend === "up" ? "text-[#EF4444]" : info.trend === "down" ? "text-[#10B981]" : "text-zinc-400")}>{info.change}</span>
                            <Sparkline data={info.sparkline} color={info.trend === "up" ? "#EF4444" : info.trend === "down" ? "#10B981" : "#A8A3AD"} trend={info.trend} />
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2">
                          <button className="flex-1 h-10 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] hover:bg-[#2B0A45] hover:border-[#2B0A45] hover:text-white text-[#0D0B0E] text-[12px] font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm">
                            <Plus className="size-3.5" /> BOQ
                          </button>
                          <button className="flex-1 h-10 rounded-full bg-white border border-[#ECE6DD] hover:bg-[#F3EBE0] text-[#0D0B0E] text-[12px] font-bold transition-all shadow-sm">
                            Quote
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* RIGHT: Dashboards & AI */}
        <div className="space-y-6">
          
          {/* Executive Finance Dashboard (BOQ Panel) */}
          <div className="bg-white rounded-[32px] border border-[#ECE6DD] p-7 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-serif text-[22px] tracking-[-0.02em] text-[#0D0B0E] leading-none">Executive BOQ</h3>
                <p className="text-[11px] font-medium text-[#8F8A94] mt-1">Real-time budget tracking</p>
              </div>
              <button className="size-9 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] hover:bg-white grid place-items-center text-[#2B0A45] transition-colors"><Download className="size-4" /></button>
            </div>

            <div className="flex items-center justify-between mb-8">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-1">Used Budget</p>
                <p className="font-serif text-[36px] tracking-tight text-[#0D0B0E] leading-none">--</p>
                <p className="text-[12px] text-purple-600 font-medium mt-1">-- Total Savings</p>
              </div>
              <div className="relative size-20">
                {/* Simulated SVG Ring */}
                <svg className="size-full transform -rotate-90" viewBox="0 0 36 36">
                  <path className="text-zinc-100" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path className="text-[#2B0A45] animate-[dash_2s_ease-out_forwards]" strokeDasharray="72, 100" strokeWidth="4" stroke="currentColor" fill="none" strokeLinecap="round" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                </svg>
                <div className="absolute inset-0 grid place-items-center">
                  <span className="text-[13px] font-bold text-[#2B0A45]">--</span>
                </div>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              {[
                { name: "Structural", amount: "--", pct: 80, color: "bg-[#2B0A45]" },
                { name: "Finishing", amount: "--", pct: 45, color: "bg-[#D4A34A]" },
                { name: "MEP", amount: "--", pct: 60, color: "bg-[#10B981]" }
              ].map(dept => (
                <div key={dept.name}>
                  <div className="flex justify-between text-[12px] font-medium mb-1.5">
                    <span className="text-[#65606B]">{dept.name}</span>
                    <span className="text-[#0D0B0E]">{dept.amount}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full", dept.color)} style={{ width: `${dept.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[20px] flex items-start gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-purple-100 text-purple-600 shrink-0"><Zap className="size-4" /></span>
              <div>
                <p className="text-[13px] font-bold text-purple-900">Procurement Score: --/100</p>
                <p className="text-[11px] text-purple-700 mt-1 leading-relaxed">Risk level is low. Bulk ordering steel next week will increase savings by 2%.</p>
              </div>
            </div>
          </div>


          {/* Notifications Panel */}
          <div className="bg-white rounded-[32px] border border-[#ECE6DD] p-7 shadow-sm">
             <div className="flex items-center justify-between mb-5">
              <h3 className="font-serif text-[20px] text-[#0D0B0E]">Live Updates</h3>
              <span className="size-8 rounded-full bg-yellow-50 text-yellow-600 grid place-items-center relative"><Bell className="size-4" /><span className="absolute top-2 right-2 size-1.5 bg-yellow-600 rounded-full" /></span>
             </div>
             <div className="space-y-4">
               {[
                 { icon: TrendingDown, color: "text-purple-600", bg: "bg-purple-50", text: "Steel prices dropped by 1.2% today.", time: "10m ago" },
                 { icon: ShieldAlert, color: "text-yellow-600", bg: "bg-yellow-50", text: "Cement delay reported from supplier.", time: "1h ago" },
                 { icon: CheckCircle, color: "text-purple-600", bg: "bg-purple-50", text: "PO-2094 approved by Head Architect.", time: "3h ago" }
               ].map((notif, i) => (
                 <div key={i} className="flex gap-3 items-start">
                   <span className={cn("size-8 rounded-full grid place-items-center shrink-0 mt-0.5", notif.bg, notif.color)}>
                     <notif.icon className="size-4" />
                   </span>
                   <div>
                     <p className="text-[13px] font-medium text-[#0D0B0E] leading-tight">{notif.text}</p>
                     <p className="text-[10px] text-[#8F8A94] mt-1">{notif.time}</p>
                   </div>
                 </div>
               ))}
             </div>
          </div>

        </div>
      </div>

      {/* ── 4. EXPANDABLE DEPARTMENT CARDS ───────────────────────────────────── */}
      <div className="pt-6">
        <h2 className="font-serif text-[32px] tracking-[-0.03em] text-[#0D0B0E] mb-6">Departments</h2>
        <div className="grid lg:grid-cols-2 gap-6">
          {[
            { icon: Boxes, title: "Structural materials", count: "128 Products", budget: "₹28L Budget", available: "92% Available" },
            { icon: Grid3x3, title: "Flooring", count: "48 Products", budget: "₹8.2L Budget", available: "95% Available" },
            { icon: ShowerHead, title: "Sanitary and bath", count: "36 Products", budget: "₹6.8L Budget", available: "100% Available" },
            { icon: PaintRoller, title: "Paint and finishes", count: "28 Products", budget: "₹4.2L Budget", available: "97% Available" }
          ].map((dept) => {
            const isExpanded = expandedDepts[dept.title] || false;
            return (
              <div key={dept.title} className="bg-white border border-[#ECE6DD] rounded-[32px] overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <button onClick={() => toggleDept(dept.title)} className="w-full flex items-center justify-between p-6 cursor-pointer text-left focus:outline-none">
                  <div className="flex items-center gap-4">
                    <span className="grid size-14 place-items-center rounded-[20px] bg-[#FCFAF6] text-[#2B0A45] border border-[#ECE6DD]">
                      <dept.icon className="size-6" />
                    </span>
                    <div>
                      <p className="font-serif text-[20px] tracking-[-0.02em] text-[#0D0B0E]">{dept.title}</p>
                      <p className="text-[12px] font-medium text-[#8F8A94] mt-0.5">{dept.count} • {dept.budget}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="hidden sm:inline-flex px-3 py-1 text-[11px] font-bold bg-purple-50 text-purple-700 rounded-full border border-purple-100">{dept.available}</span>
                    <div className={cn("grid size-8 place-items-center rounded-full bg-zinc-50 transition-transform duration-300", isExpanded && "rotate-180")}>
                      <ChevronDown className="size-4 text-[#0D0B0E]" />
                    </div>
                  </div>
                </button>
                {isExpanded && (
                  <div className="px-6 pb-6 pt-2 border-t border-[#ECE6DD] bg-zinc-50/50 animate-fadeIn">
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="bg-white p-4 rounded-[20px] border border-[#ECE6DD] shadow-sm">
                        <p className="text-[10px] uppercase font-bold text-[#8F8A94] mb-1">Top Supplier</p>
                        <p className="font-medium text-[13px] text-[#0D0B0E]">UltraTech Cement</p>
                      </div>
                      <div className="bg-white p-4 rounded-[20px] border border-[#ECE6DD] shadow-sm">
                        <p className="text-[10px] uppercase font-bold text-[#8F8A94] mb-1">Shortages</p>
                        <p className="font-medium text-[13px] text-orange-600">M20 Concrete</p>
                      </div>
                      <div className="bg-white p-4 rounded-[20px] border border-[#ECE6DD] shadow-sm">
                        <p className="text-[10px] uppercase font-bold text-[#8F8A94] mb-1">Variance</p>
                        <p className="font-medium text-[13px] text-purple-600">-3.4% (Saved)</p>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                      <div className="h-full bg-[#2B0A45] rounded-full w-[92%]" />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── 5. NEW SECTIONS: Market Intelligence & Analytics ──────────────────── */}
      <div className="pt-6 grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Market Intelligence */}
        <div>
          <h2 className="font-serif text-[32px] tracking-[-0.03em] text-[#0D0B0E] mb-6">Market Intelligence</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Cement Index", value: "--", trend: "--", graph: [1,2,3,2,4,5] },
              { label: "Steel Index", value: "--", trend: "--", graph: [5,4,3,4,2,1] },
              { label: "Fuel Impact", value: "--", trend: "--", graph: [1,1,2,3,4,5] },
              { label: "Import Duty", value: "--", trend: "--", graph: [2,2,2,2,2,2] }
            ].map(idx => (
              <div key={idx.label} className="bg-white border border-[#ECE6DD] rounded-[24px] p-5 shadow-sm hover:-translate-y-1 transition-transform">
                <p className="text-[11px] font-bold uppercase text-[#8F8A94] mb-2">{idx.label}</p>
                <div className="flex justify-between items-end">
                  <p className="font-serif text-[28px] text-[#0D0B0E] leading-none">{idx.value}</p>
                  <span className={cn("text-[12px] font-bold", idx.trend.startsWith("+") ? "text-yellow-500" : idx.trend.startsWith("-") ? "text-purple-500" : "text-zinc-400")}>{idx.trend}</span>
                </div>
                <div className="mt-4"><Sparkline data={idx.graph} color={idx.trend.startsWith("+") ? "#EF4444" : idx.trend.startsWith("-") ? "#10B981" : "#A8A3AD"} trend={idx.trend.startsWith("+") ? "up" : idx.trend.startsWith("-") ? "down" : "neutral"} /></div>
              </div>
            ))}
          </div>
        </div>

        {/* Procurement Analytics */}
        <div>
          <h2 className="font-serif text-[32px] tracking-[-0.03em] text-[#0D0B0E] mb-6">Analytics Overview</h2>
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm h-[calc(100%-3.5rem)] flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6">
              <p className="font-medium text-[16px]">Monthly Spend</p>
              <select className="bg-[#FCFAF6] border border-[#ECE6DD] rounded-full px-3 py-1.5 text-[12px] font-bold text-[#0D0B0E] outline-none"><option>Last 6 Months</option></select>
            </div>
            <div className="flex-1 flex items-end justify-between gap-2 h-40">
              {[40, 65, 45, 80, 55, 90].map((h, i) => (
                <div key={i} className="w-full bg-[#FCFAF6] rounded-t-xl relative group h-full flex items-end">
                  <div className="w-full bg-[#2B0A45] rounded-t-xl transition-all duration-500 group-hover:bg-[#D4A34A]" style={{ height: `${h}%` }} />
                  <div className="absolute -bottom-6 w-full text-center text-[10px] font-bold text-[#8F8A94]">M{i+1}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── 6. ENTERPRISE PROTECTIONS ─────────────────────────────────────────── */}
      <div className="pt-10 pb-8">
        <h2 className="font-serif text-[32px] tracking-[-0.03em] text-[#0D0B0E] mb-6">Enterprise Protections</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: ShieldCheck, title: "Verified Quality", desc: "Third-party tested & certified" },
            { icon: BadgeCheck, title: "Supplier Warranty", desc: "Manufacturer-backed cover" },
            { icon: TrendingUp, title: "AI Price Prediction", desc: "Locks best market buy rates" },
            { icon: CheckCircle2, title: "Secure Procurement", desc: "Escrow payment assurance" }
          ].map(b => (
            <div key={b.title} className="bg-white border border-[#ECE6DD] rounded-[32px] p-7 shadow-sm hover:shadow-lg hover:-translate-y-1.5 transition-all duration-400 group">
              <div className="size-14 rounded-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-100 to-[#FCFAF6] border border-[#ECE6DD] grid place-items-center mb-5 group-hover:scale-110 group-hover:bg-[#2B0A45] group-hover:text-[#D4A34A] transition-all duration-500 text-[#0D0B0E]">
                <b.icon className="size-6" />
              </div>
              <h3 className="font-serif text-[20px] text-[#0D0B0E] mb-2">{b.title}</h3>
              <p className="text-[13px] text-[#8F8A94] leading-relaxed">{b.desc}</p>
              <div className="mt-5 flex items-center text-[12px] font-bold text-[#2B0A45] gap-1 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                Learn more <ArrowUpRight className="size-3.5" />
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

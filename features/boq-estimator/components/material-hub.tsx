"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  LayoutGrid,
  Download,
  Headphones,
  ShieldCheck,
  Tag,
  Truck,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Boxes,
  Grid3x3,
  ShowerHead,
  PaintRoller,
  DoorOpen,
  Sofa,
  HardHat,
  Sparkles,
  Star,
  AlertTriangle,
  Leaf,
  Activity,
  CheckCircle2,
  TrendingUp,
  Percent,
  Clock,
  ArrowRight,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Sparkline Generator (60% opacity) ───────────────────────────────────────
function TinySparkline({ data, color = "#2B123C" }: { data: number[]; color?: string }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data
    .map((val, index) => {
      const x = (index / (data.length - 1)) * 50;
      const y = 15 - ((val - min) / range) * 12;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width="50" height="15" className="overflow-visible opacity-60 select-none">
      <polyline fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

// ─── Trust / Benefit badges ──────────────────────────────────────────────────
const benefitCards = [
  { icon: ShieldCheck, title: "Verified Quality", desc: "Third-party tested & certified" },
  { icon: BadgeCheck, title: "Supplier Warranty", desc: "Direct manufacturer-backed cover" },
  { icon: TrendingUp, title: "AI Price Prediction", desc: "Locks best market buy rates" },
  { icon: Truck, title: "Fast Delivery", desc: "Real-time dispatch coordination" },
  { icon: Tag, title: "GST Ready", desc: "Compliant B2B billing records" },
  { icon: CheckCircle2, title: "Secure Procurement", desc: "Triple-lock escrow assurance" },
];

const categories = ["All", "Cement", "Steel", "Aggregate", "Finish"] as const;

export function MaterialHub() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryParam = searchParams.get("category");
  const activeCategory = categories.find(
    (c) => c.toLowerCase() === categoryParam?.toLowerCase()
  ) || "All";

  const handleCategoryChange = (newCat: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newCat === "All") {
      params.delete("category");
    } else {
      params.set("category", newCat.toLowerCase());
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastText, setToastText] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3000);
  };

  // Expandable department cards states
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({
    "Structural materials": false,
    "Flooring": false,
  });

  const toggleDept = (title: string) => {
    setExpandedDepts((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  // Mock static details for cards matching the materials from API
  const cardExtras: Record<string, {
    stars: number;
    badge: "Verified" | "Low Stock" | "Trending" | "Eco Certified" | "Premium";
    supplier: string;
    eta: string;
    stock: string;
    quality: string;
    sparkline: number[];
  }> = {
    "opc 53 grade cement": { stars: 5, badge: "Verified", supplier: "UltraTech Cement", eta: "4 hrs", stock: "1,200 bags", quality: "ISI Certified", sparkline: [420, 415, 410, 425, 430, 422] },
    "tmt fe 550 steel": { stars: 4, badge: "Trending", supplier: "Tata Tiscon", eta: "6 hrs", stock: "18 Tons", quality: "BIS Approved", sparkline: [62, 64, 61, 65, 68, 67] },
    "river sand aggregate": { stars: 4, badge: "Eco Certified", supplier: "Ranchi Mining Co", eta: "2 hrs", stock: "250 Brass", quality: "Clean Audited", sparkline: [310, 305, 315, 308, 320, 318] },
    "emulsion wall paint": { stars: 4, badge: "Premium", supplier: "Asian Paints", eta: "24 hrs", stock: "450 Liters", quality: "Low VOC Certified", sparkline: [280, 285, 275, 290, 295, 292] },
    "aac blocks": { stars: 5, badge: "Eco Certified", supplier: "Biltech Blocks", eta: "Today", stock: "4,500 units", quality: "GreenGuard Gold", sparkline: [70, 71, 69, 73, 75, 72] }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    const queryCategory = activeCategory === "All" ? "all" : activeCategory.toLowerCase();
    fetch(`/api/materials?category=${queryCategory}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.materials) {
          setMaterials(data.materials);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch materials:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory]);

  return (
    <div className="min-h-screen bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans pb-16 text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04]">

      {/* ── 1. HERO SECTION: Executive Dashboard Header ────────────────────── */}
      <div className="pt-2 pb-4 space-y-4">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-[#C9A24D] uppercase leading-none block mb-1">
            Procurement Workspace
          </span>
          <h1 className="font-serif font-medium text-[38px] sm:text-[56px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
            Material Hub
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[11.5px] text-zinc-500 font-sans">
            <span className="flex items-center gap-1.5">
              <Boxes className="size-3.5 text-zinc-400" />
              Project <strong className="text-[#0D0B0E] font-bold">Villa Ranchi // GRB-2026-0412</strong>
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">2,186</span> Verified Materials
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#2B123C]">₹94.8L</span> Estimated Budget
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">6</span> Departments
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-zinc-400" />
              Updated 5 minutes ago
            </span>
          </div>
        </div>

        {/* KPI pills block */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-b border-black/[0.04] pb-4">
          {[
            { label: "Verified Suppliers", count: "14 Active" },
            { label: "Live Pricing", count: "Synced" },
            { label: "In Stock", count: "98.4%" },
            { label: "Budget Tracking", count: "On Target" },
            { label: "Quality Certified", count: "ISO 9001" },
            { label: "BOQ Synced", count: "Real-time" }
          ].map((kpi) => (
            <span
              key={kpi.label}
              className="px-3 py-1 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5"
            >
              <span className="size-1.5 bg-[#2B123C] rounded-full" />
              {kpi.label}: <strong className="text-[#0D0B0E] font-bold">{kpi.count}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* ── 2. SEARCH & PREMIUM TOOLBAR ────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 select-none border-b border-black/[0.04]">
        {/* Search input (500px wide target) */}
        <div className="relative flex-1 max-w-[500px]">
          <span className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
            <Search className="size-4 text-zinc-400" />
          </span>
          <input
            type="text"
            placeholder="Search materials..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-full border border-black/[0.04] bg-white text-xs text-[#0D0B0E] placeholder-zinc-400/80 focus:outline-none focus:border-[#2B123C] transition-all shadow-inner"
          />
        </div>

        {/* Right rounded ghost buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {["Filters", "Department", "Sort", "Supplier", "Availability"].map((label) => (
            <button
              key={label}
              onClick={() => handleCategoryChange(label === "Filters" ? "All" : activeCategory)}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <SlidersHorizontal className="size-3.5 text-zinc-400" />
              {label}
            </button>
          ))}
          <button className="h-11 px-3.5 rounded-full bg-white border border-black/[0.04] text-zinc-650 hover:bg-zinc-50 transition-all flex items-center justify-center cursor-pointer shadow-sm">
            <LayoutGrid className="size-4 text-zinc-400" />
          </button>
        </div>
      </div>

      {/* ── 3. MAIN CATALOG GRID ───────────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px] pt-8">

        {/* LEFT COLUMN: Categories & Cards */}
        <div className="space-y-8">

          {/* Categories select row */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar select-none">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  type="button"
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-[12px] font-bold transition-all cursor-pointer shadow-sm",
                    active
                      ? "border-[#2B123C] bg-[#2B123C] text-white"
                      : "border-black/[0.04] bg-white text-zinc-500 hover:border-[#2B123C]/30 hover:text-[#2B123C]"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Filtered Catalog grid */}
          <div className="space-y-6 text-left">
            <div className="flex items-center justify-between border-b border-black/[0.04] pb-3">
              <h2 className="font-serif font-medium text-[26px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
                Filtered Catalog
              </h2>
              <span className="text-[10px] font-extrabold bg-[#2B123C]/5 border border-[#2B123C]/10 text-[#2B123C] px-2.5 py-0.5 rounded-full">
                {materials.length} products
              </span>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 bg-white rounded-[24px] border border-black/[0.04] shadow-sm">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="size-5 animate-spin text-[#2B123C]" />
                  <span className="text-[9.5px] text-zinc-400 font-bold uppercase tracking-widest font-mono">Syncing price books...</span>
                </div>
              </div>
            ) : materials.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-[24px] border border-black/[0.04] p-8 text-zinc-400 text-xs">
                No materials found matching this query.
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2">
                {materials.map((m) => {
                  const info = cardExtras[m.name.toLowerCase()] ?? {
                    stars: 4,
                    badge: "Verified",
                    supplier: "Axis Materials",
                    eta: "Same day",
                    stock: "In Stock",
                    quality: "Standard Grade",
                    sparkline: [100, 102, 98, 105, 101, 100]
                  };

                  if (searchQuery && !m.name.toLowerCase().includes(searchQuery.toLowerCase())) return null;

                  return (
                    <div
                      key={m.id}
                      className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm hover:shadow-[0_24px_56px_rgba(0,0,0,0.06)] hover:-translate-y-1 hover:border-[#2B123C]/25 transition-all duration-300 flex flex-col justify-between group min-h-[220px]"
                    >
                      <div className="flex items-start gap-4">
                        {/* Left rounded thumbnail preview */}
                        <div className="size-20 rounded-[24px] bg-[#FFFCF6] border border-black/[0.03] overflow-hidden shrink-0 relative flex items-center justify-center">
                          <img
                            src="dashboard-img.webp"
                            alt={m.name}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-black/5" />
                        </div>

                        {/* Right details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1.5">
                            <h3 className="font-serif font-medium text-[20px] sm:text-[22px] tracking-[-0.03em] leading-tight text-[#0D0B0E] truncate">
                              {m.name}
                            </h3>

                            {/* Glass style pill */}
                            <span
                              className={cn(
                                "px-2.5 py-0.5 text-[8px] font-extrabold uppercase tracking-widest rounded-full border shrink-0",
                                info.badge === "Verified"
                                  ? "bg-[#2B123C]/10 border-[#2B123C]/20 text-[#2B123C]"
                                  : info.badge === "Trending"
                                    ? "bg-[#C9A24D]/10 border-[#C9A24D]/20 text-[#C9A24D]"
                                    : info.badge === "Eco Certified"
                                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-650"
                                      : "bg-blue-500/10 border-blue-500/20 text-blue-650"
                              )}
                            >
                              {info.badge}
                            </span>
                          </div>

                          <p className="font-sans text-[12px] text-zinc-400 uppercase tracking-wider mt-0.5 leading-none">
                            {m.category}
                          </p>

                          {/* Star rating */}
                          <div className="flex items-center gap-0.5 mt-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={cn(
                                  "size-3",
                                  i < info.stars ? "text-[#C9A24D] fill-[#C9A24D]" : "text-zinc-200"
                                )}
                              />
                            ))}
                          </div>

                          <p className="font-sans font-normal text-xs text-zinc-550 leading-relaxed mt-2 truncate">
                            {m.description}
                          </p>
                        </div>
                      </div>

                      {/* Specs Row */}
                      <div className="grid grid-cols-2 gap-y-2 mt-4 pt-3.5 border-t border-black/[0.04] text-[11px] text-zinc-500">
                        <div>Supplier: <strong className="text-[#0D0B0E] font-bold">{info.supplier}</strong></div>
                        <div>ETA: <strong className="text-[#0D0B0E] font-bold">{info.eta}</strong></div>
                        <div>Stock: <strong className="text-[#0D0B0E] font-bold">{info.stock}</strong></div>
                        <div>Quality: <strong className="text-[#0D0B0E] font-bold">{info.quality}</strong></div>
                      </div>

                      {/* Bottom action and price curve */}
                      <div className="flex items-center justify-between mt-4.5 pt-3 border-t border-black/[0.03] select-none">

                        {/* Price curve sparkline */}
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">Vol:</span>
                          <TinySparkline data={info.sparkline} color="#2B123C" />
                        </div>

                        {/* Price & Unit (large numerical font) */}
                        <div className="text-right flex items-baseline gap-1">
                          <span className="font-serif font-medium text-[28px] sm:text-[34px] text-[#2B123C] tracking-[-0.03em] leading-none group-hover:scale-102 transition-transform">
                            ₹{m.rateInr}
                          </span>
                          <span className="font-sans font-normal text-[12px] text-zinc-400">
                            / {m.unit}
                          </span>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Expandable Department Cards Section */}
          <div className="space-y-4 pt-4 border-t border-black/[0.04] select-none text-left">
            <h3 className="font-serif font-medium text-[22px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">
              Construction Departments
            </h3>

            <div className="grid gap-4">
              {[
                { icon: Boxes, title: "Structural materials", count: "128 Products", budget: "₹28L Budget", available: "92% Available" },
                { icon: Grid3x3, title: "Flooring", count: "48 Products", budget: "₹8.2L Budget", available: "95% Available" },
                { icon: ShowerHead, title: "Sanitary and bath", count: "36 Products", budget: "₹6.8L Budget", available: "100% Available" },
                { icon: PaintRoller, title: "Paint and finishes", count: "28 Products", budget: "₹4.2L Budget", available: "97% Available" }
              ].map((dept) => {
                const Icon = dept.icon;
                const isExpanded = expandedDepts[dept.title] || false;

                return (
                  <div
                    key={dept.title}
                    className="bg-white border border-black/[0.04] rounded-[24px] shadow-sm hover:shadow-md transition-all overflow-hidden"
                  >
                    <button
                      onClick={() => toggleDept(dept.title)}
                      className="w-full flex items-center justify-between p-6 cursor-pointer text-left focus:outline-none"
                    >
                      <div className="flex items-center gap-4">
                        <span className="grid size-12 place-items-center rounded-[16px] bg-[#2B123C]/5 text-[#2B123C]">
                          <Icon className="size-5.5" />
                        </span>
                        <div>
                          <p className="font-serif font-medium text-[18px] tracking-[-0.03em] text-[#0D0B0E]">{dept.title}</p>
                          <p className="font-sans text-[11px] text-zinc-400 mt-0.5">{dept.count} • {dept.budget}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-[10px] font-extrabold bg-emerald-500/10 text-emerald-650 px-2.5 py-0.5 rounded-full border border-emerald-500/15">
                          {dept.available}
                        </span>
                        <ChevronDown className={cn("size-4 text-zinc-400 transition-transform duration-300", isExpanded && "rotate-180")} />
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-6 pb-6 pt-2 border-t border-black/[0.03] bg-[#FFFCF6]/50 space-y-4 animate-fadeIn">
                        {/* Mini Analytics inside expanded department */}
                        <div className="flex justify-between items-center text-[11px] text-zinc-450">
                          <span>Usage volatility: Optimal</span>
                          <span>Budget variance: -3.4%</span>
                        </div>
                        <div className="w-full h-1 bg-zinc-200 rounded-full overflow-hidden">
                          <div className="h-full bg-[#2B123C] rounded-full" style={{ width: "92%" }} />
                        </div>
                        <p className="text-[11.5px] text-zinc-550 leading-relaxed font-sans">
                          Structural parameters audit verified. Primary supplies from Tata Tiscon and UltraTech match specified design parameters.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Live BOQ & AI Assistant */}
        <div className="space-y-6 self-start lg:sticky lg:top-4 select-none">

          {/* Redesigned Live BOQ Panel */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm text-left space-y-5">
            <div className="flex items-center justify-between border-b border-black/[0.03] pb-3">
              <div>
                <h2 className="font-serif font-medium text-[20px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Live BOQ</h2>
                <p className="text-[9.5px] text-zinc-400 mt-0.5 uppercase tracking-wider font-bold">Intelligent estimation</p>
              </div>
              <button
                type="button"
                className="h-8 px-3.5 rounded-full border border-black/[0.04] bg-white text-[10px] font-bold text-[#0D0B0E] hover:bg-[#FFFCF6] transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <Download className="size-3.5 text-zinc-400" /> Export
              </button>
            </div>

            {/* Price section */}
            <div>
              <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Current Estimated Cost</p>
              <p className="font-serif font-medium text-[34px] text-[#0D0B0E] leading-none mt-1 tracking-tight">₹94.8L</p>

              {/* Animated budget progress bar */}
              <div className="w-full h-1.5 bg-zinc-150 rounded-full overflow-hidden mt-3 relative">
                <div className="absolute top-0 bottom-0 left-0 bg-[#2B123C] rounded-full animate-pulse" style={{ width: "72%" }} />
              </div>
              <p className="text-[10px] text-zinc-400 text-right mt-1.5">72% of total target budget</p>
            </div>

            {/* Department breakdown progress list */}
            <div className="space-y-3.5 pt-2 border-t border-black/[0.03]">
              {[
                { label: "Civil and structural", value: "₹38.4L", pct: 80, color: "bg-[#2B123C]" },
                { label: "Flooring and tiling", value: "₹8.2L", pct: 35, color: "bg-[#C9A24D]" },
                { label: "Sanitary and plumbing", value: "₹6.8L", pct: 30, color: "bg-[#76508A]" },
                { label: "Electrical and wiring", value: "₹5.4L", pct: 40, color: "bg-[#A66F45]" },
                { label: "modular kitchen", value: "₹9.6L", pct: 50, color: "bg-[#C9A24D]" }
              ].map((line) => (
                <div key={line.label} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium">
                    <span className="text-zinc-550 truncate max-w-[70%]">{line.label}</span>
                    <span className="text-[#0D0B0E] font-bold">{line.value}</span>
                  </div>
                  <div className="w-full h-1 bg-zinc-100 rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full", line.color)} style={{ width: `${line.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* GST line */}
            <div className="flex items-center justify-between border-t border-black/[0.04] pt-3 text-[11.5px] text-zinc-400 font-bold uppercase">
              <span>GST (18%)</span>
              <span className="text-[#0D0B0E]">₹14.4L</span>
            </div>

            {/* Savings Success Card */}
            <div className="rounded-[20px] bg-[#F0FDF4] border border-[#BBF7D0] p-4.5 flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-[#2B123C]/10 text-[#2B123C] shrink-0 select-none">
                <Sparkles className="size-4 text-[#2B123C]" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[#2B123C]">Smart savings enabled</p>
                <p className="text-[11px] text-emerald-650 leading-tight mt-0.5">
                  You are <strong className="text-[#2B123C] font-extrabold font-mono text-[12.5px] tracking-tight">6.2%</strong> below estimated budget.
                </p>
              </div>
            </div>

          </div>

          {/* AI assistant recommendation box */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm text-left space-y-4">
            <div className="flex items-center gap-2 select-none">
              <span className="relative grid size-8 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C]">
                <span className="absolute size-2 bg-[#C9A24D] rounded-full top-0 right-0 animate-ping" />
                <Sparkles className="size-4.5 text-[#2B123C]" />
              </span>
              <div>
                <h3 className="font-serif font-medium text-[16px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Ask AI Assistant</h3>
                <p className="text-[8px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">Procurement co-pilot</p>
              </div>
            </div>

            <p className="font-sans font-normal text-xs text-zinc-550 leading-relaxed">
              Need help selecting materials or optimizing shipping timelines? Talk with our AI directly.
            </p>

            <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl select-none">
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">AI Recommendation</p>
              <p className="text-[11.5px] text-[#2B123C] font-medium leading-relaxed font-sans">
                Based on your BOQ, switching to <strong className="text-[#0D0B0E] font-bold">AAC Block X</strong> can reduce overall brickwork cost by <strong className="text-[#0D0B0E] font-extrabold font-mono tracking-tight text-[12.5px]">₹1.8L</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2 select-none pt-2">
              <button
                type="button"
                onClick={() => showToast("Launching AI planning assistant...")}
                className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#2B123C] hover:bg-[#3D1A52] text-white text-[11px] font-bold transition-all cursor-pointer shadow-sm shadow-[#2B123C]/15"
              >
                <Sparkles className="size-3.5" /> Ask AI
              </button>
              <button
                type="button"
                onClick={() => showToast("Routing request to local PM...")}
                className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-full border border-black/[0.05] bg-white text-[11px] font-bold text-zinc-650 hover:bg-[#FFFCF6] transition-all cursor-pointer shadow-sm"
              >
                <Headphones className="size-3.5" /> Talk Expert
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* ── 4. BOTTOM BENEFIT CARDS ────────────────────────────────────────── */}
      <div className="mt-10 select-none text-left">
        <h3 className="font-serif font-medium text-[22px] tracking-[-0.03em] leading-tight text-[#0D0B0E] mb-4.5">
          Enterprise Protections
        </h3>

        <div className="grid grid-cols-2 lg:grid-cols-6 gap-5 bg-[#FFFCF6]">
          {benefitCards.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="bg-white border border-black/[0.04] rounded-[24px] p-6 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md hover:-translate-y-0.5 transition-all select-none min-h-[140px]"
              >
                <span className="grid size-9 place-items-center rounded-full bg-[#2B123C]/5 text-[#2B123C] shrink-0 shadow-inner">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-[12.5px] font-bold text-[#0D0B0E] leading-tight">{b.title}</p>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-snug">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Search, SlidersHorizontal, Download, Headphones, ShieldCheck, Tag, Truck, BadgeCheck,
  ChevronDown, ChevronRight, Boxes, Grid3x3, ShowerHead, PaintRoller, Sparkles,
  CheckCircle2, TrendingUp, Loader2, Mic, Command, Heart, Scale, MessageSquare,
  AlertCircle, ArrowUpRight, BarChart3, PieChart, Bell, FileText, CheckCircle, CircleDashed,
  TrendingDown, Box, History, Activity, Zap, ShieldAlert
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { KPICard } from "@/components/ui/kpi-card";
import { Tabs } from "@/components/ui/tabs";
import { ToolbarContainer, ToolbarActions, ToolbarSearch, DropdownButton, PrimaryCTAButton } from "@/components/ui/toolbar";
import { fetchMaterials, categoryLabel } from "@/lib/client/materials";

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

// Catalogue photo, from /public/images. The item name is tried first so a
// distinct product gets its own photo — "AAC Blocks" sits in the aggregate
// category but must not show a sand pile. Patterns are specific enough that a
// name can't pull an item off-theme: only product words match, so a steel "GI
// Binding Wire" still falls through to the steel category image.
const NAME_IMAGES: [RegExp, string][] = [
  [/\bblock|\bbrick|\baac\b|masonry/, "/images/concrete_block.webp"],
  [/\btile|marble|granite|ceramic|vitrified/, "/images/vitrified_tile.webp"],
  [/\bpaint|primer|putty|emulsion|enamel/, "/images/paint_bucket.webp"],
  [/\bcement|\brmc\b|mortar/, "/images/cement_bag.webp"],
  [/\bsand\b|aggregate|gravel|grit|murram/, "/images/river_sand.webp"],
  [/\bsteel|\btmt\b|rebar|reinforce/, "/images/steel_rebar.webp"],
];

// Category is the fallback, so every item still resolves to something on-theme.
const CATEGORY_IMAGES: [RegExp, string][] = [
  [/cement|concrete|rmc|mortar/, "/images/cement_bag.webp"],
  [/steel|tmt|iron|reinforce/, "/images/steel_rebar.webp"],
  [/aggregate|sand|gravel|stone|grit|murram/, "/images/river_sand.webp"],
  [/block|brick|aac|masonry/, "/images/concrete_block.webp"],
  [/paint|finish|coat/, "/images/paint_bucket.webp"],
  [/tile|floor|marble|granite|ceramic/, "/images/vitrified_tile.webp"],
  [/electric|wiring/, "/images/electrical_layout.webp"],
  [/plumb|sanitary|bath/, "/images/plumbing_layout.webp"],
];

const FALLBACK_IMAGE = "/images/construction_site.webp";

function categoryImage(category: string, name = ""): string {
  const byName = NAME_IMAGES.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1];
  if (byName) return byName;
  const hay = category.toLowerCase();
  return CATEGORY_IMAGES.find(([pattern]) => pattern.test(hay))?.[1] ?? FALLBACK_IMAGE;
}

const statusChips = [
  { label: "Verified Suppliers", color: "bg-[#2B0A45]", text: "text-[#2B0A45]" },
  { label: "Live Pricing", color: "bg-[#2B0A45]", text: "text-[#2B0A45]" },
  { label: "Budget Tracking", color: "bg-[#D4A34A]", text: "text-[#D4A34A]" },
  { label: "AI Optimized", color: "bg-[#D4A34A]", text: "text-[#D4A34A]" },
];

export function MaterialHub() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryParam = searchParams.get("category");

  const [searchQuery, setSearchQuery] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({ "Structural materials": true });

  // The whole catalogue is fetched once and filtered client-side: the category
  // tabs are derived from it, so a server-side narrow would hide the very
  // categories the tabs need to list.
  const { data: materials = [], isLoading: loading } = useQuery({
    queryKey: ["materials", "all"],
    queryFn: () => fetchMaterials("all"),
    retry: false,
  });

  // Keyed on the raw category value, with the prettified name kept alongside:
  // categoryLabel() isn't reversible ("wall_finish" -> "Wall Finish"), so
  // lowercasing the label back into a lookup key would silently miss.
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const m of materials) {
      if (!m.category || m.category === "—") continue;
      const key = m.category.toLowerCase();
      if (!seen.has(key)) seen.set(key, categoryLabel(m.category));
    }
    return [
      { key: "all", label: "All" },
      ...[...seen.entries()]
        .map(([key, label]) => ({ key, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    ];
  }, [materials]);

  const activeCategory =
    categories.find((c) => c.key === categoryParam?.toLowerCase())?.key ?? "all";

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false),
    );
  }, [materials, searchQuery]);

  const visibleMaterials = useMemo(
    () =>
      activeCategory === "all"
        ? searchMatches
        : searchMatches.filter((m) => m.category.toLowerCase() === activeCategory),
    [searchMatches, activeCategory],
  );

  const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  // Derived from visibleMaterials, so the tiles describe the current category /
  // search selection rather than the whole catalogue. "Categories" stays a
  // catalogue-wide count — it's the filter's own domain, not a filtered result.
  const kpiData = useMemo(() => {
    const rated = visibleMaterials.filter((m) => m.rateInr > 0);
    const avgRate = rated.length
      ? rated.reduce((sum, m) => sum + m.rateInr, 0) / rated.length
      : 0;
    const filtered = visibleMaterials.length !== materials.length;
    return [
      {
        label: filtered ? "Items Shown" : "Catalogue Items",
        value: String(visibleMaterials.length),
        icon: Box,
      },
      { label: "Categories", value: String(Math.max(0, categories.length - 1)), icon: Boxes },
      { label: "Average Rate", value: rated.length ? inr(avgRate) : "--", icon: PieChart },
      {
        label: "Priced Items",
        value: `${rated.length}/${visibleMaterials.length}`,
        icon: Activity,
      },
    ];
  }, [visibleMaterials, materials, categories]);

  // `key` is the raw category value, already lowercased.
  const handleCategoryChange = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (key === "all") params.delete("category");
    else params.set("category", key);
    router.push(`${pathname}?${params.toString()}`);
  };

  const toggleDept = (title: string) => setExpandedDepts(prev => ({ ...prev, [title]: !prev[title] }));

  return (
    <div className="min-h-screen bg-[#FCFAF6] p-4 md:p-8 space-y-8 font-sans text-[#0D0B0E] selection:bg-[#2B0A45] selection:text-[#D4A34A] rounded-[24px] border border-[#ECE6DD] relative overflow-hidden z-0 shadow-sm">

      {/* ── 1. HERO SECTION: Command Center ───────────────────────────────────── */}
      <PageHeader
        title="Material Hub"
        metadata={
          <>
            <PageHeaderMeta label="Catalogue" value="Shared across all projects" />
            <PageHeaderMeta label="Items" value={loading ? "Loading…" : `${materials.length}`} />
          </>
        }
        kpis={kpiData.map((kpi, idx) => (
          <KPICard key={idx} label={kpi.label} value={kpi.value} icon={kpi.icon} />
        ))}
      />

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
      <ToolbarContainer className="sticky top-4 z-20 pb-4">
        {/* Search */}
        <ToolbarSearch
          placeholder="Search materials, suppliers, or categories..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          containerClassName="max-w-xl"
        />

        {/* Filters */}
        <ToolbarActions>
          {["Department", "Supplier", "Availability", "Price Range"].map(label => (
            <DropdownButton key={label}>
              {label}
            </DropdownButton>
          ))}
          <PrimaryCTAButton icon={SlidersHorizontal}>
            Filter
          </PrimaryCTAButton>
        </ToolbarActions>
      </ToolbarContainer>

      {/* ── 3. MAIN WORKSPACE (Grid Layout) ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8">

        {/* LEFT: Catalog */}
        <div className="space-y-6">
          {/* Segmented Control Categories */}
          <Tabs
            tabs={categories.map(cat => ({ id: cat.key, label: cat.label }))}
            trailing={
              <span className="text-[15px] font-medium text-[#8F8A94] whitespace-nowrap">
                <span className="text-[17px] font-bold tabular-nums text-[#0D0B0E]">{visibleMaterials.length}</span>
                {visibleMaterials.length === 1 ? " item" : " items"}
              </span>
            }
            activeTab={activeCategory}
            onChange={handleCategoryChange}
            className="mb-8"
          />

          {/* Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full py-20 flex flex-col items-center justify-center">
                <Loader2 className="size-8 text-[#2B0A45] animate-spin mb-4" />
                <p className="text-[#8F8A94] text-xs font-mono uppercase tracking-widest">Loading Catalog...</p>
              </div>
            ) : visibleMaterials.length === 0 ? (
              <div className="col-span-full py-20 text-center text-[#8F8A94] text-sm font-medium border border-dashed border-[#D0C9D6] rounded-[32px]">
                No materials match your criteria.
              </div>
            ) : (
              visibleMaterials.map(m => {
                return (
                  <div key={m.id} className="group bg-white rounded-[28px] border border-[#ECE6DD] p-3 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_60px_rgba(43,10,69,0.08)] hover:border-[#D0C9D6] transition-all duration-500 ease-out flex flex-col hover:-translate-y-1.5 relative overflow-hidden">

                    {/* Top Thumbnail */}
                    <div className="relative w-full aspect-[16/9] rounded-[20px] bg-zinc-100 overflow-hidden mb-4 isolate">
                      <img
                        src={categoryImage(m.category, m.name)}
                        alt={m.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[1200ms] ease-out"
                      />
                      <div className="absolute inset-0 bg-black/5 group-hover:bg-black/20 transition-colors duration-500" />

                      {/* Floating Badge */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className="px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest rounded-full backdrop-blur-md shadow-sm border bg-[#2B0A45] text-white border-[#2B0A45]">
                          {categoryLabel(m.category)}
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
                      <h3 className="font-serif text-[20px] leading-tight tracking-[-0.02em] text-[#0D0B0E] mb-1 line-clamp-1">{m.name}</h3>
                      <p className="text-[12px] text-[#8F8A94] font-medium mb-3 uppercase tracking-wider">{categoryLabel(m.category)}</p>

                      {m.description && (
                        <p className="text-[12.5px] text-[#65606B] leading-relaxed mb-4 line-clamp-2">{m.description}</p>
                      )}

                      {/* Bottom Pricing */}
                      <div className="mt-auto pt-4 border-t border-[#ECE6DD]">
                        <div className="flex items-end justify-between mb-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-0.5">Rate</p>
                            <div className="flex items-baseline gap-1">
                              {m.rateInr > 0 ? (
                                <>
                                  <span className="font-serif text-[26px] tracking-tight text-[#0D0B0E] leading-none group-hover:text-[#2B0A45] transition-colors">{inr(m.rateInr)}</span>
                                  <span className="text-[12px] text-[#8F8A94]">/{m.unit}</span>
                                </>
                              ) : (
                                <span className="font-serif text-[20px] tracking-tight text-[#A8A3AD] leading-none">Rate on request</span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-widest text-[#A8A3AD] mb-0.5">Unit</p>
                            <p className="text-[13px] font-medium text-[#0D0B0E]">{m.unit}</p>
                          </div>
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
                <p className="text-[12px] text-[#2B0A45] font-medium mt-1">-- Total Savings</p>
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
                { name: "MEP", amount: "--", pct: 60, color: "bg-[#A8A3AD]" }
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

            <div className="p-4 bg-[#FCFAF6] border border-[#ECE6DD] rounded-[20px] flex items-start gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-[#2B0A45]/10 text-[#D4A34A] shrink-0"><Zap className="size-4" /></span>
              <div>
                <p className="text-[13px] font-bold text-[#2B0A45]">Procurement Score: --/100</p>
                <p className="text-[11px] text-[#0D0B0E] mt-1 leading-relaxed">Risk level is low. Bulk ordering steel next week will increase savings by 2%.</p>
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
                { icon: TrendingDown, color: "text-[#2B0A45]", bg: "bg-[#2B0A45]/10", text: "Steel prices dropped by 1.2% today.", time: "10m ago" },
                { icon: ShieldAlert, color: "text-[#D4A34A]", bg: "bg-[#D4A34A]/10", text: "Cement delay reported from supplier.", time: "1h ago" },
                { icon: CheckCircle, color: "text-[#2B0A45]", bg: "bg-[#2B0A45]/10", text: "PO-2094 approved by Head Architect.", time: "3h ago" }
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
                    <span className="hidden sm:inline-flex px-3 py-1 text-[11px] font-bold bg-[#2B0A45]/5 text-[#2B0A45] rounded-full border border-[#2B0A45]/10">{dept.available}</span>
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
                        <p className="font-medium text-[13px] text-[#D4A34A]">M20 Concrete</p>
                      </div>
                      <div className="bg-white p-4 rounded-[20px] border border-[#ECE6DD] shadow-sm">
                        <p className="text-[10px] uppercase font-bold text-[#8F8A94] mb-1">Variance</p>
                        <p className="font-medium text-[13px] text-[#2B0A45]">-3.4% (Saved)</p>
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
              { label: "Cement Index", value: "--", trend: "--", graph: [1, 2, 3, 2, 4, 5] },
              { label: "Steel Index", value: "--", trend: "--", graph: [5, 4, 3, 4, 2, 1] },
              { label: "Fuel Impact", value: "--", trend: "--", graph: [1, 1, 2, 3, 4, 5] },
              { label: "Import Duty", value: "--", trend: "--", graph: [2, 2, 2, 2, 2, 2] }
            ].map(idx => (
              <div key={idx.label} className="bg-white border border-[#ECE6DD] rounded-[24px] p-5 shadow-sm hover:-translate-y-1 transition-transform">
                <p className="text-[11px] font-bold uppercase text-[#8F8A94] mb-2">{idx.label}</p>
                <div className="flex justify-between items-end">
                  <p className="font-serif text-[28px] text-[#0D0B0E] leading-none">{idx.value}</p>
                  <span className={cn("text-[12px] font-bold", idx.trend.startsWith("+") ? "text-[#2B0A45]" : idx.trend.startsWith("-") ? "text-[#D4A34A]" : "text-[#A8A3AD]")}>{idx.trend}</span>
                </div>
                <div className="mt-4"><Sparkline data={idx.graph} color={idx.trend.startsWith("+") ? "#2B0A45" : idx.trend.startsWith("-") ? "#D4A34A" : "#A8A3AD"} trend={idx.trend.startsWith("+") ? "up" : idx.trend.startsWith("-") ? "down" : "neutral"} /></div>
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
                  <div className="absolute -bottom-6 w-full text-center text-[10px] font-bold text-[#8F8A94]">M{i + 1}</div>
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

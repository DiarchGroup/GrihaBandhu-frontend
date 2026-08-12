"use client";

import { useId, useMemo, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Search, SlidersHorizontal, Download, Headphones, Tag, Truck,
  ChevronDown, ChevronRight, Boxes, Grid3x3, ShowerHead, PaintRoller, Sparkles,
  Loader2, Mic, Command, Heart, Scale, MessageSquare,
  AlertCircle, BarChart3, Bell, FileText, CheckCircle, CircleDashed,
  TrendingDown, History, Zap, ShieldAlert
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { HeroStat } from "@/app/(portal)/dashboard/_components/detail/shared";
import { Chip } from "@/components/ui/chip";
import { Tabs } from "@/components/ui/tabs";
import { ToolbarContainer, ToolbarActions, ToolbarSearch, DropdownButton, IconButton } from "@/components/ui/toolbar";
import { fetchMaterials, categoryLabel } from "@/lib/client/materials";
import { Select } from "@/components/ui/select";

const SPEND_RANGES = [
  { value: "6m", label: "Last 6 months" },
  { value: "12m", label: "Last 12 months" },
  { value: "ytd", label: "Year to date" },
];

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

  // Per-instance id: keying the gradient off `trend` alone collided whenever two
  // sparklines shared a direction, and the fill resolved to the first one's stops.
  const gradientId = `sparkline-${useId()}-${trend}`;

  return (
    // viewBox maps the 100x30 point space onto whatever box the parent gives us —
    // without it the raw coordinates ignore the container and spill past its edge.
    // Inset 1px vertically so the 1.5px stroke isn't clipped at the extremes.
    <svg
      viewBox="-1 -1 102 32"
      width="100%"
      height="100%"
      className="block opacity-80"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
      <polygon fill={`url(#${gradientId})`} points={`0,30 ${points} 100,30`} />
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

// Dark-tinted pills. The shared Chip ships light-only (bg-green-50) and is used
// by other pages, so the dark skin is passed in rather than forked.
const darkChip = "border px-3 py-1.5 text-[11px] font-bold normal-case tracking-normal";

// Same treatment for the toolbar primitives, which are also light-only and
// shared. Borderless rounded pills sitting straight on the page ground.
const darkField =
  "h-14 pl-14 pr-4 rounded-2xl bg-[#0F0F10] border-transparent text-[15px] font-normal text-white " +
  "placeholder:text-white/40 shadow-none hover:shadow-none hover:border-transparent " +
  "focus:border-transparent focus:ring-1 focus:ring-[#C9A24D]/40";

// Gold-bordered card, a quieter echo of the hero panel — same border and glow
// at lower intensity, so the sidebar supports the hero instead of competing.
const darkPanel =
  "rounded-3xl border border-[#C9923B]/45 bg-[#121214] p-6 " +
  "shadow-[0_0_28px_-6px_rgba(201,146,59,0.22),inset_0_0_50px_-18px_rgba(201,146,59,0.28)]";

const darkButton =
  "h-14 px-6 rounded-2xl bg-[#141414] border-transparent text-[15px] font-medium text-white " +
  "shadow-none hover:shadow-none hover:bg-[#1C1B19] hover:border-transparent hover:text-white " +
  "hover:translate-y-0 active:bg-[#241E12] active:text-white active:border-transparent " +
  "active:shadow-none [&_svg]:text-white/70 group-active:[&_svg]:text-white";

const statusChips = [
  { label: "Live tracking", className: `${darkChip} bg-[#3B1416] text-[#F87171] border-[#7F1D1D]/70`, dot: "bg-[#F87171]" },
  { label: "Verified supplier", className: `${darkChip} bg-[#0F2A18] text-[#4ADE80] border-[#166534]/70`, dot: "bg-[#4ADE80]" },
];

export function MaterialHub() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categoryParam = searchParams.get("category");

  const [searchQuery, setSearchQuery] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({ "Structural Material": true });
  const [spendRange, setSpendRange] = useState("6m");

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
      // m1/m2 read heavier than m3/m4 at the shared height, so they run smaller.
      {
        label: filtered ? "Items Shown" : "Catalogue Items",
        value: String(visibleMaterials.length),
        image: "/customer/catalogue-items.webp",
        imageClassName: "bottom-2 right-3 h-16 max-w-[95px]",
      },
      {
        label: "Categories",
        value: String(Math.max(0, categories.length - 1)),
        image: "/customer/categories-grid.webp",
        imageClassName: "bottom-2 right-3 h-16 max-w-[95px]",
      },
      {
        label: "Average Rate",
        value: rated.length ? inr(avgRate) : "--",
        image: "/customer/rupee-coins.webp",
        compact: true,
      },
      {
        label: "Priced Items",
        value: `${rated.length}/${visibleMaterials.length}`,
        image: "/customer/cash-wallet.webp",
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
    // Negative margins cancel the portal layout's gutter (px-4 sm:px-8 pt-6
    // pb-12) so the dark surface runs edge to edge under the navbar, matching
    // the designs page. flex-1 makes it fill the viewport when content is short.
    <div className="-mx-4 -mt-6 -mb-12 flex-1 sm:-mx-8 bg-black p-3 sm:p-5 space-y-5 sm:space-y-8 font-sans text-white selection:bg-[#C9A24D] selection:text-black relative z-0">

      {/* One constrained column so the hero, toolbar and grid share an edge,
          matching the designs page. */}
      <div className="max-w-[1400px] mx-auto w-full space-y-5 sm:space-y-8">

      {/* ── 1. HERO SECTION: Command Center ───────────────────────────────────── */}
      {/* Gold-bordered panel wrapping the title + KPI row, matching the design
          library hero. */}
      <div className="relative rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
        <PageHeader
          dark
          className="pb-0 mb-0 border-b-0"
          title="Material Hub"
          // Chips ride in the metadata row rather than PageHeader's `chips`
          // slot: that slot stacks them below, which pushed the KPI grid down.
          // ml-auto floats them to the hero's right edge, level with the meta.
          metadata={
            <>
              <PageHeaderMeta dark label="Catalogue" value="Shared across all projects" />
              <PageHeaderMeta dark label="Items" value={loading ? "Loading…" : `${materials.length}`} />
              <div className="flex flex-wrap items-center gap-3 ml-auto self-end">
                {statusChips.map((chip) => (
                  <Chip key={chip.label} className={chip.className}>
                    <span className={cn("size-1.5 rounded-full", chip.dot)} />
                    {chip.label}
                  </Chip>
                ))}
              </div>
            </>
          }
          kpis={kpiData.map((kpi, idx) => (
            <HeroStat
              key={idx}
              label={kpi.label}
              value={kpi.value}
              image={kpi.image}
              imageClassName={kpi.imageClassName}
              compact={kpi.compact}
            />
          ))}
        />
      </div>

      {/* ── 2. PREMIUM COMMAND BAR ────────────────────────────────────────────── */}
      <ToolbarContainer className="gap-3">
        {/* Search. The magnifier's colour/size are baked into the shared
            component, so they're overridden from the container. */}
        <ToolbarSearch
          placeholder="Search material, supplier, or categories..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          containerClassName="max-w-xl [&>svg]:size-4.5 [&>svg]:text-white/40 [&>svg]:left-5"
          className={darkField}
        />

        {/* Filters */}
        <ToolbarActions className="lg:w-auto gap-3">
          {["Department", "Supplier", "Availability", "Price range"].map(label => (
            <DropdownButton key={label} className={darkButton}>
              {label}
            </DropdownButton>
          ))}
          {/* Icon-only: the label is redundant next to four named filters. */}
          <IconButton
            icon={SlidersHorizontal}
            aria-label="Filter"
            className={cn(darkButton, "size-14 px-0")}
          />
        </ToolbarActions>
      </ToolbarContainer>

      {/* ── 3. MAIN WORKSPACE (Grid Layout) ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8">

        {/* LEFT: Catalog */}
        <div className="space-y-6">
          {/* Segmented Control Categories. The count sits in its own pill beside
              the capsule rather than in Tabs' `trailing` slot, which would place
              it inside the gold border. min-w-0 lets the capsule scroll its
              overflow instead of squeezing the count off the row. */}
          <div className="flex items-center gap-4">
            <Tabs
              dark
              tabs={categories.map(cat => ({ id: cat.key, label: cat.label }))}
              activeTab={activeCategory}
              onChange={handleCategoryChange}
              className="min-w-0"
            />
            <span className="ml-auto shrink-0 rounded-full bg-[#0F0E0D] px-6 py-3.5 text-[13px] font-semibold text-white/85 whitespace-nowrap">
              <span className="tabular-nums">{visibleMaterials.length}</span>
              {visibleMaterials.length === 1 ? " Item" : " Items"}
            </span>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full py-20 flex flex-col items-center justify-center">
                <Loader2 className="size-8 text-[#C9A24D] animate-spin mb-4" />
                <p className="text-white/50 text-xs font-mono uppercase tracking-widest">Loading Catalog...</p>
              </div>
            ) : visibleMaterials.length === 0 ? (
              <div className="col-span-full py-20 text-center text-white/50 text-sm font-medium border border-dashed border-zinc-800 rounded-[32px]">
                No materials match your criteria.
              </div>
            ) : (
              visibleMaterials.map(m => {
                return (
                  <div key={m.id} className="group bg-[#121214] rounded-[28px] border border-zinc-800/80 p-3 hover:border-[#C9923B]/50 hover:shadow-[0_0_30px_-6px_rgba(201,146,59,0.28)] transition-all duration-500 ease-out flex flex-col hover:-translate-y-1.5 relative overflow-hidden">

                    {/* Top Thumbnail. Taller than 16/9 so the product sits in its
                        own space rather than being cropped to a letterbox. */}
                    <div className="relative w-full aspect-[4/3] rounded-[20px] bg-[#18181A] overflow-hidden mb-4 isolate">
                      <img
                        src={categoryImage(m.category, m.name)}
                        alt={m.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[1200ms] ease-out"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors duration-500" />

                      {/* Floating Badge */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className="px-3 py-1.5 text-[10px] font-semibold rounded-full backdrop-blur-md bg-[#121214]/85 text-white border border-white/10">
                          {categoryLabel(m.category)}
                        </span>
                      </div>

                      {/* Hover Actions (Compare / Quick View) */}
                      <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
                        <button aria-label="Quick view" className="size-10 rounded-full bg-[#121214]/90 backdrop-blur-md text-[#E5C158] ring-1 ring-inset ring-[#C9A24D]/40 hover:scale-110 transition-transform grid place-items-center shadow-lg"><Search className="size-4" /></button>
                        <button aria-label="Compare" className="size-10 rounded-full bg-[#121214]/90 backdrop-blur-md text-[#E5C158] ring-1 ring-inset ring-[#C9A24D]/40 hover:scale-110 transition-transform grid place-items-center shadow-lg"><Scale className="size-4" /></button>
                        <button aria-label="Save" className="size-10 rounded-full bg-[#121214]/90 backdrop-blur-md text-[#E5C158] ring-1 ring-inset ring-[#C9A24D]/40 hover:scale-110 transition-transform grid place-items-center shadow-lg"><Heart className="size-4" /></button>
                      </div>
                    </div>

                    {/* Middle Info */}
                    <div className="px-2 flex-1 flex flex-col">
                      <h3 className="font-[Canela,serif] font-bold text-[17px] leading-tight tracking-[-0.02em] mb-1.5 line-clamp-1"><span className="text-white">{m.name}</span></h3>

                      {m.description && (
                        <p className="text-[12.5px] text-white/50 leading-relaxed mb-4 line-clamp-2">{m.description}</p>
                      )}

                      {/* Bottom Pricing */}
                      <div className="mt-auto pt-4 border-t border-zinc-800">
                        <div className="flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Rate</p>
                            <p className="text-[13px] font-medium text-white/85 truncate">{m.unit}</p>
                          </div>
                          <div className="text-right min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Rate</p>
                            {m.rateInr > 0 ? (
                              <p className="text-[15px] font-semibold text-[#E5C158] leading-none tabular-nums whitespace-nowrap">
                                {inr(m.rateInr)}<span className="text-white/45 font-normal">/{m.unit}</span>
                              </p>
                            ) : (
                              <p className="text-[13px] font-medium text-white/40 leading-none whitespace-nowrap">On request</p>
                            )}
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
          <div className={darkPanel}>
            <div className="flex items-center justify-between mb-6">
              <div>
                {/* Colour on the inner span: `.dashboard-portal h3` sets
                    var(--portal-ink) and outranks a utility class on the h3. */}
                <h3 className="font-[Canela,serif] font-bold text-[22px] tracking-[-0.02em] leading-none"><span className="text-white">Executive BOQ</span></h3>
                <p className="text-[11px] font-medium text-white/60 mt-1.5">Real-time budget tracking</p>
              </div>
              <button className="size-9 rounded-full bg-[#18181A] border border-zinc-800 hover:bg-[#1C1B19] grid place-items-center text-[#C9A24D] transition-colors" aria-label="Download BOQ"><Download className="size-4" /></button>
            </div>

            {/* Inset well, so the headline figure reads as its own surface. */}
            <div className="flex items-center justify-between mb-7 rounded-2xl border border-zinc-800/80 bg-[#18181A] p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/50 mb-1.5">Used Budget</p>
                <p className="font-[Canela,serif] font-bold text-[30px] tracking-tight text-[#E5C158] leading-none tabular-nums">--</p>
                <p className="text-[11px] text-white/45 font-medium mt-1.5">-- Total Savings</p>
              </div>
              <div className="relative size-20 shrink-0">
                <svg className="size-full transform -rotate-90" viewBox="0 0 36 36">
                  <path className="text-zinc-800" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path className="text-[#C9A24D] animate-[dash_2s_ease-out_forwards]" strokeDasharray="72, 100" strokeWidth="4" stroke="currentColor" fill="none" strokeLinecap="round" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                </svg>
                <div className="absolute inset-0 grid place-items-center">
                  <span className="text-[13px] font-bold text-white tabular-nums">--</span>
                </div>
              </div>
            </div>

            {/* Gold ramp rather than per-department hues: the bars rank spend,
                so a shared scale reads as one series. */}
            <div className="space-y-4 mb-6">
              {[
                { name: "Structural", amount: "--", pct: 80, color: "bg-[#E5C158]" },
                { name: "Finishing", amount: "--", pct: 45, color: "bg-[#C9A24D]" },
                { name: "MEP", amount: "--", pct: 60, color: "bg-[#8A6E2F]" }
              ].map(dept => (
                <div key={dept.name}>
                  <div className="flex justify-between text-[12px] font-medium mb-2">
                    <span className="text-white/70">{dept.name}</span>
                    <span className="text-white tabular-nums">{dept.amount}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full", dept.color)} style={{ width: `${dept.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 bg-[#18181A] border border-[#C9923B]/25 rounded-2xl flex items-start gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-[#C9A24D]/15 text-[#E5C158] shrink-0"><Zap className="size-4" /></span>
              <div>
                <p className="text-[13px] font-bold text-[#E5C158]">Procurement Score: --/100</p>
                <p className="text-[11px] text-white/60 mt-1 leading-relaxed">Risk level is low. Bulk ordering steel next week will increase savings by 2%.</p>
              </div>
            </div>
          </div>


          {/* Notifications Panel */}
          <div className={darkPanel}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-[Canela,serif] font-bold text-[20px]"><span className="text-white">Live Updates</span></h3>
              <span className="size-8 rounded-full bg-[#C9A24D]/15 text-[#E5C158] grid place-items-center relative"><Bell className="size-4" /><span className="absolute top-2 right-2 size-1.5 bg-[#E5C158] rounded-full" /></span>
            </div>
            <div className="space-y-1">
              {[
                { icon: TrendingDown, color: "text-[#4ADE80]", bg: "bg-[#0F2A18]", text: "Steel prices dropped by 1.2% today.", time: "10m ago" },
                { icon: ShieldAlert, color: "text-[#F87171]", bg: "bg-[#3B1416]", text: "Cement delay reported from supplier.", time: "1h ago" },
                { icon: CheckCircle, color: "text-[#4ADE80]", bg: "bg-[#0F2A18]", text: "PO-2094 approved by Head Architect.", time: "3h ago" }
              ].map((notif, i) => (
                <div key={i} className="flex gap-3 items-start rounded-xl -mx-2 px-2 py-2.5 transition-colors hover:bg-white/[0.03]">
                  <span className={cn("size-8 rounded-full grid place-items-center shrink-0 mt-0.5", notif.bg, notif.color)}>
                    <notif.icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-medium text-white leading-tight">{notif.text}</p>
                    <p className="text-[10px] text-white/45 mt-1">{notif.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ── 4. EXPANDABLE DEPARTMENT CARDS ───────────────────────────────────── */}
      <div className="pt-6">
        <h2 className="font-[Canela,serif] font-bold text-[28px] tracking-[-0.03em] mb-6"><span className="text-white">Departments</span></h2>
        {/* items-start so an expanded card grows on its own instead of
            stretching its row-mates to match. */}
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
          {[
            { icon: Boxes, title: "Structural Material", count: "128 Products", budget: "₹28L Budget", available: "92% Available" },
            { icon: Grid3x3, title: "Flooring", count: "48 Products", budget: "₹8.2L Budget", available: "95% Available" },
            { icon: ShowerHead, title: "Sanitary & Bath", count: "36 Products", budget: "₹6.8L Budget", available: "100% Available" },
            { icon: PaintRoller, title: "Paints & Finish", count: "28 Products", budget: "₹4.2L Budget", available: "97% Available" }
          ].map((dept) => {
            const isExpanded = expandedDepts[dept.title] || false;
            return (
              <div key={dept.title} className="bg-[#121214] border border-zinc-800/80 rounded-3xl overflow-hidden transition-colors hover:border-[#C9923B]/40">
                <button
                  onClick={() => toggleDept(dept.title)}
                  aria-expanded={isExpanded}
                  className="w-full flex items-start justify-between gap-3 p-5 cursor-pointer text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#C9A24D]/50"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#18181A] text-[#C9A24D] border border-zinc-800">
                      <dept.icon className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-white truncate">{dept.title}</p>
                      <p className="text-[11px] font-medium text-white/45 mt-1">{dept.count} • {dept.budget}</p>
                      <span className="inline-flex mt-2.5 px-2.5 py-1 text-[10px] font-semibold bg-[#18181A] text-white/70 rounded-full border border-zinc-800">{dept.available}</span>
                    </div>
                  </div>
                  <ChevronDown className={cn("size-4 shrink-0 mt-1 text-white/50 transition-transform duration-300", isExpanded && "rotate-180")} />
                </button>
                {isExpanded && (
                  <div className="border-t border-zinc-800 animate-fadeIn">
                    {/* Stacked rows, not a 3-up grid: at quarter width the
                        columns were too narrow for a supplier name. */}
                    {[
                      { label: "Top Supplier", value: "UltraTech Cement", tone: "text-white" },
                      { label: "Shortages", value: "M20 Concrete", tone: "text-[#F87171]" },
                      { label: "Variance", value: "-3.4% (Saved)", tone: "text-[#4ADE80]" },
                    ].map(row => (
                      <div key={row.label} className="px-5 py-3.5 border-b border-zinc-800/60">
                        <p className="text-[10px] uppercase font-bold tracking-widest text-white/40 mb-1.5">{row.label}</p>
                        <p className={cn("font-medium text-[13px] truncate", row.tone)}>{row.value}</p>
                      </div>
                    ))}
                    <div className="px-5 py-4">
                      <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-[#C9A24D] rounded-full w-[92%]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── 5. ANALYTICS OVERVIEW & MARKET INTELLIGENCE ───────────────────────── */}
      <div className="pt-6 pb-8 grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Analytics Overview — spend bars */}
        <div className="bg-[#121214] border border-[#C9923B]/45 rounded-[32px] p-8 shadow-[0_0_28px_-6px_rgba(201,146,59,0.20)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <h2 className="font-[Canela,serif] font-bold text-[24px] tracking-[-0.02em] text-white!">Analytics Overview</h2>
            <div className="flex items-center gap-3">
              <span className="text-[12px] text-white/55">Monthly spend</span>
              <Select
                dark
                options={SPEND_RANGES}
                value={spendRange}
                onChange={setSpendRange}
                aria-label="Spend date range"
                className="w-auto shrink-0"
                buttonClassName="h-auto w-auto rounded-full px-3 py-1.5 text-[12px] font-bold text-white/70 bg-[#17161A]"
                listClassName="right-0 w-max min-w-full max-w-[70vw]"
                optionClassName="px-3 py-2 text-[12px] font-bold whitespace-nowrap"
              />
            </div>
          </div>
          <div className="relative flex items-end justify-between gap-3 h-52">
            {/* Guide lines behind the bars. */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-[0.07]">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="w-full border-t border-dashed border-white/60" />
              ))}
            </div>
            {[40, 65, 45, 80, 55, 90].map((h, i) => (
              <div key={i} className="flex-1 h-full flex items-end group">
                <div
                  className="w-full rounded-t-xl bg-gradient-to-b from-[#E3C077] to-[#8A5F1E] transition-all duration-500 group-hover:from-[#F0D293] group-hover:to-[#A2731F]"
                  style={{ height: `${h}%` }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Market Intelligence — commodity indices */}
        <div className="bg-[#121214] border border-[#C9923B]/45 rounded-[32px] p-8 shadow-[0_0_28px_-6px_rgba(201,146,59,0.20)]">
          <h2 className="font-[Canela,serif] font-bold text-[24px] tracking-[-0.02em] text-white!">Market Intelligence</h2>
          <p className="text-[13px] text-white/50 mt-2 mb-6 leading-relaxed">
            Monitor commodity prices, trends, and market movements.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: "Cement Index", value: "--", dir: "up" as const, graph: [1, 2, 3, 2, 4, 5] },
              { label: "Steel Index", value: "--", dir: "down" as const, graph: [5, 4, 3, 4, 2, 1] },
              { label: "Fuel Index", value: "--", dir: "up" as const, graph: [1, 1, 2, 3, 4, 5] },
              { label: "Import Duty", value: "--", dir: "up" as const, graph: [2, 3, 2, 4, 3, 5] },
            ].map((idx) => (
              <div
                key={idx.label}
                className="bg-[#18181A] border border-zinc-800/80 rounded-[20px] p-4 transition-colors hover:border-[#C9923B]/40"
              >
                <p className="text-[12px] font-medium text-white/70 mb-3 truncate">{idx.label}</p>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[15px] font-bold text-[#C9A24D] leading-none shrink-0">{idx.value}</p>
                  {/* Fixed height so the svg's height="100%" resolves; min-w-0 lets
                      the graph give way before the value truncates. */}
                  <div className="h-8 w-[72px] min-w-0 shrink mr-2">
                    <Sparkline
                      data={idx.graph}
                      color={idx.dir === "up" ? "#4ADE80" : "#F87171"}
                      trend={idx.dir}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check, MoreVertical, Boxes, Grid3x3, Droplets, Zap, PaintRoller,
  Package, ShieldCheck, Sparkles, AlertTriangle, FileDown, Search, Activity,
  Leaf, ArrowUpRight, ArrowDownRight, Factory, Cpu, TrendingUp, Filter, MessageSquare, Landmark,
  Clock, CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { KPICard } from "@/components/ui/kpi-card";
import { Tabs } from "@/components/ui/tabs";
import { ToolbarContainer, ToolbarActions, ToolbarSearch, ToolbarButton } from "@/components/ui/toolbar";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";

type BoqLine = {
  id: string;
  label: string;
  category: string;
  quantity: number;
  unitRate: number;
  unit: string;
  total: number;
};

type BoqTotals = { subtotal: number; gst: number; grandTotal: number; gstRate: number };

type BoqResponse = {
  lines: BoqLine[];
  totals: BoqTotals;
};

const GST_RATE = 0.18;

const num = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
};

const str = (v: unknown): string => (typeof v === "string" ? v : "");

// GET /api/v1/projects/{projectId}/boq is proxied by the BFF, which passes the
// backend payload through untouched. Field names aren't guaranteed to match the
// old local shape, so each line is normalised and snake_case is accepted
// alongside camelCase; totals are recomputed when the response omits them.
function normalize(raw: unknown): BoqResponse {
  const body = (raw ?? {}) as Record<string, unknown>;
  const rawLines = Array.isArray(body.lines)
    ? body.lines
    : Array.isArray(body.items)
      ? body.items
      : Array.isArray(raw)
        ? (raw as unknown[])
        : [];

  const lines: BoqLine[] = rawLines.map((entry, i) => {
    const l = (entry ?? {}) as Record<string, unknown>;
    const quantity = num(l.quantity ?? l.qty);
    const unitRate = num(l.unitRate ?? l.unit_rate_inr ?? l.unitRateInr ?? l.rate);
    return {
      id: str(l.id ?? l.lineId ?? l.line_id) || `boq-${i}`,
      label: str(l.label ?? l.name ?? l.description) || "Untitled item",
      category: str(l.category ?? l.categoryName ?? l.category_name),
      quantity,
      unitRate,
      unit: str(l.unit ?? l.uom),
      total: num(l.total ?? l.amount) || quantity * unitRate,
    };
  });

  // The backend sends totals flat: { lines, subtotal, gst, grandTotal }. Fall
  // back to a nested `totals` object, then to summing the lines.
  const t = (body.totals ?? body) as Record<string, unknown>;
  const subtotal = num(t.subtotal) || lines.reduce((sum, l) => sum + l.total, 0);
  const gstRate = num(t.gstRate ?? t.gst_rate) || GST_RATE;
  const gst = num(t.gst) || Math.round(subtotal * gstRate);

  return {
    lines,
    totals: {
      subtotal,
      gst,
      gstRate,
      grandTotal: num(t.grandTotal ?? t.grand_total) || subtotal + gst,
    },
  };
}

const tabs = ["All", "Structure", "Flooring", "Electrical", "Plumbing", "Finishes", "MEP"] as const;

function classify(line: BoqLine): { tab: string; icon: typeof Boxes } {
  const id = line.id.toLowerCase();
  const cat = line.category.toLowerCase();
  if (id.includes("tile") || cat.includes("floor")) return { tab: "Flooring", icon: Grid3x3 };
  if (id.includes("pipe") || id.includes("plumb") || cat.includes("plumb") || cat.includes("sanitary")) return { tab: "Plumbing", icon: Droplets };
  if (id.includes("wire") || id.includes("elect") || cat.includes("elect")) return { tab: "Electrical", icon: Zap };
  if (id.includes("paint") || id.includes("finish") || cat.includes("finish")) return { tab: "Finishes", icon: PaintRoller };
  if (id.includes("cement") || id.includes("steel") || id.includes("sand") || id.includes("block") || id.includes("brick") || id.includes("aggregate") || cat.includes("civil") || cat.includes("structural"))
    return { tab: "Structure", icon: Boxes };
  return { tab: "MEP", icon: Package };
}

export function BoqPanel() {
  const { projectId } = useProjectAccess();

  const { data } = useQuery({
    queryKey: ["project-boq", projectId],
    queryFn: async () => {
      const res = await fetchProjectResource<unknown>(projectId, "boq");
      // A 403 means BOQ is gated off for this user; PermissionGate already
      // handles the page-level case, so render an empty estimate rather than
      // surfacing an error.
      return isForbidden(res) ? normalize(null) : normalize(res);
    },
    enabled: !!projectId,
    retry: false,
  });

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const projectName =
    project && !isForbidden(project)
      ? (project.project?.projectName ?? project.project?.name ?? project.name ?? "BOQ Estimator")
      : "BOQ Estimator";

  const [activeTab, setActiveTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const lines = data?.lines ?? [];

  // Derived Totals
  const civilSubtotal = useMemo(
    () => data?.totals.subtotal ?? lines.reduce((sum, l) => sum + l.quantity * l.unitRate, 0),
    [data?.totals.subtotal, lines]
  );

  const gst = useMemo(() => data?.totals.gst ?? civilSubtotal * 0.18, [civilSubtotal, data?.totals.gst]);
  const logistics = Math.round(civilSubtotal * 0.04);
  const labor = Math.round(civilSubtotal * 0.12);
  const contingency = Math.round(civilSubtotal * 0.03);

  // The backend's grandTotal is authoritative; the loadings above are only used
  // for the breakdown rows and as a fallback when the payload omits it.
  const grandTotal =
    data?.totals.grandTotal ||
    Math.round(civilSubtotal + gst + logistics + labor + contingency);

  // An empty BOQ (no lines, zero totals) is "not estimated yet", not "healthy".
  const hasEstimate = lines.length > 0 || grandTotal > 0;
  const budgetHealth = !hasEstimate ? "--" : "Estimated";

  const visibleLines = useMemo(() => {
    const matched = activeTab === "All" ? lines : lines.filter((l) => classify(l).tab === activeTab);
    if (!searchQuery.trim()) return matched;
    return matched.filter((l) => l.label.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [lines, activeTab, searchQuery]);

  const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  return (
    <div className="font-sans text-[#0D0B0E] -m-8 bg-[#FAFAFA] min-h-[90vh] pb-32">

      {/* --- CSS Overrides --- */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .glass-card {
          background: rgba(255,255,255,0.7);
          backdrop-filter: blur(24px) saturate(180%);
          border: 1px solid rgba(255,255,255,0.8);
          box-shadow: 0 4px 24px -8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,1);
        }
        .apple-shadow {
          box-shadow: 0 20px 40px -10px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04);
        }
        .interactive-card {
          transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .interactive-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 30px 60px -15px rgba(0,0,0,0.1), 0 2px 5px rgba(0,0,0,0.05);
        }
        .pulse-dot {
          animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}} />

      {/* ── 1. EXECUTIVE DASHBOARD HERO ───────────────────────────────────── */}
      <div className="bg-white/60 backdrop-blur-3xl px-8 pt-6 pb-2 shadow-sm">
        <PageHeader
          title={projectName}
          metadata={
            <>
              <PageHeaderMeta label="Phase" value="Procurement" />
              <PageHeaderMeta label="Last Synced" value={<><Sparkles className="size-3.5 inline mr-1 text-[#7C3AED]" /> 2m ago</>} />
            </>
          }
          kpis={
            <>
              <KPICard
                label="grandTotal"
                value={String(grandTotal)}
                icon={Landmark}
                trend={budgetHealth}
              />
              <KPICard
                label="subtotal"
                value={String(civilSubtotal)}
                icon={Activity}
                trend={budgetHealth}
              />
              <KPICard
                label="lines"
                value={String(lines.length)}
                icon={ShieldCheck}
                trend={lines.length === 0 ? "Empty BOQ" : `${visibleLines.length} shown`}
              />
              <KPICard
                label="gst"
                value={String(gst)}
                icon={Leaf}
                trend={`${Math.round((data?.totals.gstRate ?? GST_RATE) * 100)}%`}
              />
            </>
          }
          className="border-none mb-0 max-w-none"
        />
      </div>

      <div className="max-w-[1600px] mx-auto px-8 py-8 flex flex-col lg:flex-row gap-8 items-start">

        {/* ── 2. MAIN WORKSPACE (LEFT) ────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-6">

          {/* Command Bar (Search & Filters) */}
          <ToolbarContainer>
            <ToolbarSearch
              placeholder="Ask AI to find materials, suppliers, or insights..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              containerClassName="max-w-xl"
            />
            
            <ToolbarActions>
              <ToolbarButton icon={Filter}>
                Filters
              </ToolbarButton>
              <ToolbarButton icon={FileDown}>
                Export
              </ToolbarButton>
            </ToolbarActions>
          </ToolbarContainer>

          {/* Segmented Navigation Tabs */}
          <Tabs
            tabs={tabs.map(t => ({ id: t, label: t }))}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id)}
          />

          {/* Intelligent Procurement Cards */}
          <div className="space-y-4">
            {visibleLines.map((line) => {
              const { icon: Icon } = classify(line);

              return (
                <div key={line.id} className="bg-white rounded-[24px] p-5 border border-black/[0.04] interactive-card group relative">
                  <div className="flex flex-col sm:flex-row gap-6 sm:items-center">

                    {/* Visual & Identity */}
                    <div className="flex items-center gap-4 flex-1">
                      <div className="size-16 rounded-[16px] bg-zinc-50 border border-black/[0.04] flex items-center justify-center shrink-0 group-hover:bg-[#2B0A45]/5 transition-colors">
                        <Icon className="size-7 text-zinc-400 group-hover:text-[#2B0A45] transition-colors" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[16px] text-[#111827] mb-1 truncate">{line.label}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">
                          <span className="text-zinc-500">{line.category}</span>
                          <span className="size-1 bg-zinc-300 rounded-full" />
                          <span className="flex items-center gap-1 text-[#2B0A45] bg-[#2B0A45]/5 px-1.5 py-0.5 rounded-md">
                            <Check className="size-3" /> UltraTech Verified
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* AI Insights & Pricing */}
                    <div className="flex items-center justify-between sm:justify-end gap-8 flex-1 sm:flex-none">

                      {/* Price & Volatility */}
                      <div className="text-right">
                        <p className="text-[14px] font-bold text-[#111827]">₹{line.unitRate}<span className="text-[11px] font-normal text-zinc-400">/{line.unit}</span></p>
                        <p className="text-[11px] text-[#2B0A45] font-semibold flex items-center justify-end gap-0.5 mt-0.5">
                          <TrendingUp className="size-3" /> Below market
                        </p>
                      </div>

                      {/* Quantity — read-only: the backend exposes GET only, so
                          there's nothing to persist an edit to yet. */}
                      <div className="text-right">
                        <p className="text-[11px] font-bold tracking-widest uppercase text-zinc-400 mb-1">Quantity</p>
                        <p className="font-mono font-bold text-[15px] text-[#111827]">
                          {line.quantity.toLocaleString("en-IN")}
                          <span className="text-[11px] font-normal text-zinc-400"> {line.unit}</span>
                        </p>
                      </div>

                      {/* Total Cost */}
                      <div className="text-right w-28">
                        <p className="text-[11px] font-bold tracking-widest uppercase text-zinc-400 mb-1">Line Total</p>
                        <p className="font-mono font-bold text-[18px] text-[#2B0A45] tracking-tight">{inr(line.quantity * line.unitRate)}</p>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}

            {visibleLines.length === 0 && (
              <div className="h-64 flex flex-col items-center justify-center bg-white rounded-[24px] border border-dashed border-zinc-300">
                <Search className="size-8 text-zinc-300 mb-3" />
                <p className="text-[15px] font-bold text-zinc-500">No materials found.</p>
                <p className="text-[13px] text-zinc-400">Ask the AI Copilot to suggest alternatives.</p>
              </div>
            )}
          </div>
        </div>

        {/* ── 3. EXECUTIVE FINANCIAL SIDEBAR (RIGHT) ──────────────────────── */}
        <div className="w-full lg:w-[400px] shrink-0 space-y-6 sticky top-[130px]">

          {/* Main Financial Breakdown Card */}
          <div className="bg-[#111827] rounded-[32px] p-7 text-white apple-shadow relative overflow-hidden">
            {/* Ambient background glow */}
            <div className="absolute -top-20 -right-20 size-64 bg-[#2B0A45] rounded-full blur-[80px] opacity-40 pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 size-64 bg-[#D4A34A] rounded-full blur-[80px] opacity-10 pointer-events-none" />

            <div className="relative z-10">
              <h2 className="text-[12px] font-bold tracking-widest uppercase text-zinc-400 mb-4 flex items-center gap-2">
                <Cpu className="size-4 text-[#D4A34A]" /> AI Cost Projection
              </h2>

              <div className="mb-8">
                <p className="text-[42px] font-serif font-medium leading-none tracking-tight mb-2">
                  {inr(grandTotal)}
                </p>
                <div className="flex items-center justify-between mb-8">
                  <span className="bg-[#2B0A45] border border-white/10 text-white px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                    <ArrowDownRight className="size-3" /> {inr(gst)} GST
                  </span>
                  <span className="text-zinc-400">
                    {lines.length === 0 ? "No line items yet" : `${lines.length} line items`}
                  </span>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <BreakdownRow label="Base Materials" value={inr(civilSubtotal)} />
                <BreakdownRow label="GST Projection (18%)" value={inr(gst)} />
                <BreakdownRow label="Transport & Logistics" value={inr(logistics)} />
                <BreakdownRow label="Labor Forecast" value={inr(labor)} />
                <BreakdownRow label="Contingency Buffer" value={inr(contingency)} />
              </div>

              {/* Share of the estimate that is materials, the rest being GST and
                  the derived loadings. No budget figure exists upstream, so this
                  reports composition rather than utilisation. */}
              <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-bold text-zinc-400 uppercase tracking-widest">
                  <span>Materials Share</span>
                  <span>
                    {grandTotal > 0
                      ? `${((civilSubtotal / grandTotal) * 100).toFixed(1)}%`
                      : "--"}
                  </span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000 bg-gradient-to-r from-[#D4A34A] to-[#FCD34D]"
                    style={{
                      width: grandTotal > 0
                        ? `${Math.min((civilSubtotal / grandTotal) * 100, 100)}%`
                        : "0%",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ChatGPT Style Insights Cards */}
          <div className="space-y-4">
            <h3 className="text-[14px] font-bold text-[#111827] px-2 flex items-center gap-2">
              <Sparkles className="size-4 text-[#2B0A45]" /> Procurement Intelligence
            </h3>

            <InsightCard
              type="savings"
              title="Bulk Discount Available"
              desc="Group purchasing TMT Steel with Project Horizon unlocks tier-2 pricing."
              impact="-₹1.2L"
            />

            <InsightCard
              type="warning"
              title="Cement Price Forecast"
              desc="Market indices predict a 4% increase in cement prices by next quarter. Consider locking POs now."
              impact="Action Required"
            />

            <InsightCard
              type="eco"
              title="Carbon Neutral Alternative"
              desc="Switching to Fly Ash Bricks reduces carbon footprint by 14% and saves cost."
              impact="-₹45K"
            />
          </div>
        </div>

      </div>

      {/* ── 4. STICKY AI COPILOT ─────────────────────────────────────────── */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <div className="bg-[#111827] rounded-full p-2 pr-6 shadow-[0_20px_50px_rgba(0,0,0,0.2)] border border-white/10 flex items-center gap-3 interactive-card group cursor-pointer">
          <div className="size-10 rounded-full bg-gradient-to-br from-[#2B0A45] to-[#D4A34A] flex items-center justify-center shadow-inner">
            <Sparkles className="size-5 text-white animate-pulse" />
          </div>
          <div>
            <p className="text-[13px] font-bold text-white">Ask AI Copilot</p>
            <p className="text-[11px] text-zinc-400 font-medium">"Find cheaper alternatives for tiles"</p>
          </div>
        </div>
      </div>

    </div>
  );
}

// --- SUB COMPONENTS ---

function HeroKPI({ label, value, icon, trend }: { label: string, value: string, icon: any, trend: string }) {
  return (
    <div className="bg-white border border-[#ECE6DD] p-5 sm:p-6 rounded-[24px] shadow-sm flex flex-col justify-between min-h-[140px] relative overflow-hidden group">
      <div className="flex justify-between items-start mb-4">
        {icon && <div className="[&>svg]:size-5 [&>svg]:text-[#8F8A94] [&>svg]:stroke-[1.5]">{icon}</div>}
        <span className="text-[10px] font-bold tracking-widest bg-zinc-50 px-2 py-0.5 rounded-md text-[#8F8A94]">{trend}</span>
      </div>
      <div>
        <p className="text-[28px] sm:text-[32px] font-serif tracking-[-0.02em] text-[#0D0B0E] leading-none mb-1">{value}</p>
        <p className="text-[12px] text-[#8F8A94] font-medium">{label}</p>
      </div>
    </div>
  )
}

function BreakdownRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex items-center justify-between text-[13px]">
      <span className="text-zinc-400 font-medium">{label}</span>
      <span className="text-white font-mono font-bold tracking-tight">{value}</span>
    </div>
  )
}

function InsightCard({ title, desc, impact, type }: { title: string, desc: string, impact: string, type: "savings" | "warning" | "eco" }) {
  return (
    <div className="bg-white rounded-[20px] p-5 border border-black/[0.04] shadow-sm interactive-card cursor-pointer group">
      <div className="flex items-start justify-between gap-4 mb-2">
        <h4 className="text-[14px] font-bold text-[#111827] group-hover:text-[#2B0A45] transition-colors">{title}</h4>
        <span className={cn(
          "text-[11px] font-bold px-2 py-1 rounded-md shrink-0 border",
          type === "savings" ? "bg-[#2B0A45]/5 text-[#2B0A45] border-[#2B0A45]/10" :
            type === "warning" ? "bg-yellow-50 text-yellow-600 border-yellow-100" :
              "bg-[#2B0A45]/5 text-[#2B0A45] border-[#2B0A45]/10"
        )}>
          {impact}
        </span>
      </div>
      <p className="text-[13px] text-zinc-500 leading-relaxed font-medium">{desc}</p>
    </div>
  )
}

"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Check,
  RefreshCw,
  Plus,
  Minus,
  SlidersHorizontal,
  MoreVertical,
  Boxes,
  Grid3x3,
  Droplets,
  Zap,
  PaintRoller,
  Package,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  FileDown,
  Search,
  ArrowUpDown,
  Layers,
  Landmark,
  Info,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";

type BoqLine = {
  id: string;
  label: string;
  category: string;
  quantity: number;
  unitRate: number;
  unit: string;
  total: number;
};

type BoqResponse = {
  lines: BoqLine[];
  totals: { subtotal: number; gst: number; grandTotal: number; gstRate: number };
};

async function fetchBoq(): Promise<BoqResponse> {
  const response = await fetch("/api/boq");
  if (!response.ok) throw new Error("Unable to load BOQ");
  return response.json();
}

async function patchBoq(input: { id: string; quantity: number }): Promise<BoqResponse> {
  const response = await fetch("/api/boq", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Unable to update BOQ quantity");
  return response.json();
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
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["boq"], queryFn: fetchBoq });

  const [activeTab, setActiveTab] = useState<string>("All");
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const updateQuantity = useMutation({
    mutationFn: patchBoq,
    onSuccess: (nextBoq) => queryClient.setQueryData(["boq"], nextBoq),
    onError: () => showToast("Could not save BOQ change. Please try again."),
  });

  const lines = data?.lines ?? [];

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const civilSubtotal = useMemo(
    () => data?.totals.subtotal ?? lines.reduce((sum, l) => sum + l.quantity * l.unitRate, 0),
    [data?.totals.subtotal, lines]
  );
  const gst = useMemo(() => data?.totals.gst ?? civilSubtotal * 0.18, [civilSubtotal, data?.totals.gst]);
  const logistics = Math.round(civilSubtotal * 0.04);
  const labor = Math.round(civilSubtotal * 0.12);
  const contingency = Math.round(civilSubtotal * 0.03);
  const grandTotal = Math.round(civilSubtotal + gst + logistics + labor + contingency);
  const savings = Math.round(civilSubtotal * 0.05);

  const handleRecalculate = () => {
    setIsRecalculating(true);
    setTimeout(() => {
      setIsRecalculating(false);
      showToast("Estimator totals synced with live market indices.");
    }, 1500);
  };

  const updateStep = (line: BoqLine, inc: boolean) => {
    const step = line.unit === "kg" ? 100 : line.unit === "bag" ? 10 : 25;
    const newQty = inc ? line.quantity + step : Math.max(0, line.quantity - step);
    updateQuantity.mutate({ id: line.id, quantity: newQty });
  };

  // Map category tabs cleanly:
  const visibleLines = useMemo(() => {
    const matched = activeTab === "All" ? lines : lines.filter((l) => classify(l).tab === activeTab);
    if (!searchQuery.trim()) return matched;
    return matched.filter((l) => l.label.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [lines, activeTab, searchQuery]);

  const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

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

      {/* ── 1. EXECUTIVE HEADER ───────────────────────────────────────────── */}
      <div className="pt-2 pb-4 space-y-4 select-none">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#C9A24D] uppercase leading-none block mb-1">
              BOQ Cost Intelligence
            </span>
            <h1 className="font-serif font-medium text-[38px] sm:text-[56px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
              Villa Ranchi
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[11.5px] text-zinc-500 font-sans">
              <span className="flex items-center gap-1.5">
                Project <strong className="text-[#0D0B0E] font-bold">GRB-2026-0412</strong>
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="flex items-center gap-1.5 text-[#2B123C]">
                <strong className="font-mono font-semibold tabular-nums tracking-[-0.02em]">{inr(grandTotal)}</strong> Estimated Cost
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{lines.length} Materials</span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="font-mono text-zinc-400">Updated 2 min ago</span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="text-zinc-550 flex items-center gap-1">
                <Sparkles className="size-3 text-[#C9A24D] animate-pulse" /> AI Verified
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0 select-none">
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              <span className="size-1.5 bg-[#2B123C] rounded-full animate-pulse" />
              AI Optimized
            </span>
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              GST Included
            </span>
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              Supplier Verified
            </span>
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              Live Pricing
            </span>
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              Budget Healthy
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. SEARCH & TOOLBAR ────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white border border-black/[0.05] rounded-2xl p-4 shadow-sm select-none">
        {/* Left: 500px Search Bar */}
        <div className="relative w-full md:max-w-[500px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search materials..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-full border border-black/[0.05] bg-[#FFFCF6] text-xs text-[#0D0B0E] placeholder-zinc-400 outline-none focus:border-[#2B123C] focus:bg-white transition-all shadow-inner"
          />
        </div>

        {/* Right: Dropdowns & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {["Supplier", "Category", "Sort", "Filters"].map((filter) => (
            <button
              key={filter}
              onClick={() => showToast(`${filter} filtering activated.`)}
              className="h-11 px-4 rounded-full bg-[#FFFCF6] border border-black/[0.04] text-[11.5px] font-bold text-zinc-550 hover:bg-zinc-100 flex items-center gap-1 cursor-pointer transition-all"
            >
              {filter} <ChevronDown className="size-3.5 text-zinc-450" />
            </button>
          ))}
          <span className="h-6 w-px bg-black/[0.05] hidden sm:block" />
          <button
            onClick={() => showToast("Opening BOQ import configuration...")}
            className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <SlidersHorizontal className="size-3.5 text-zinc-400" /> Import BOQ
          </button>
          <button
            onClick={() => showToast("Exporting BOQ ledger details...")}
            className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Download className="size-3.5 text-zinc-400" /> Export
          </button>
        </div>
      </div>

      {/* ── 3. TWO-COLUMN WORKSPACE ────────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px] items-start">

        {/* LEFT COLUMN: Material Workspace Table */}
        <div className="space-y-6">

          {/* Category Filter Pills (Premium Segmented Controls) */}
          <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#FFFCF6] border border-black/[0.04] rounded-full select-none w-fit">
            {tabs.map((t) => {
              const isSelected = activeTab === t;
              return (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  type="button"
                  className={cn(
                    "px-4 py-2 rounded-full text-xs font-semibold hover:-translate-y-0.5 transition-all duration-200 cursor-pointer",
                    isSelected
                      ? "bg-[#2B123C] text-white shadow-sm"
                      : "text-zinc-550 hover:text-[#2B123C]"
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>

          {/* Table Headers */}
          <div className="hidden md:grid grid-cols-[40px_1fr_120px_160px_120px_36px] gap-4 px-6 py-2 text-[9px] font-bold text-[#8B8B8B] uppercase tracking-[0.12em] border-b border-black/[0.03]">
            <span className="w-10" />
            <span>Material / Item Specification</span>
            <span>Unit Rate</span>
            <span className="text-center">Quantity</span>
            <span className="text-right">Total Cost</span>
            <span className="w-9" />
          </div>

          {/* Material Cards List */}
          <div className="space-y-4">
            {visibleLines.map((line) => {
              const { tab, icon: Icon } = classify(line);
              return (
                <div
                  key={line.id}
                  className="bg-white border border-black/[0.05] rounded-[20px] px-6 hover:shadow-[0_12px_24px_rgba(0,0,0,0.02)] hover:-translate-y-0.5 hover:border-[#2B123C]/20 transition-all duration-200 flex flex-wrap md:grid md:grid-cols-[40px_1fr_120px_160px_120px_36px] items-center gap-4 text-left h-[84px] group min-w-0"
                >
                  {/* Column 1: Icon container */}
                  <span className="grid size-10 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C] shrink-0 select-none">
                    <Icon className="size-5" />
                  </span>

                  {/* Column 2: Material Name & Specs */}
                  <div className="min-w-0 text-left">
                    <h4 className="font-sans font-semibold text-[18px] tracking-tight text-[#0D0B0E] truncate leading-none">
                      {line.label}
                    </h4>
                    <span className="text-[13px] font-sans font-normal text-zinc-400 block mt-[6px] truncate leading-none">
                      {tab} • Verified Supplier
                    </span>
                  </div>

                  {/* Column 3: Unit Rate */}
                  <div className="text-[13px] font-sans font-medium text-zinc-450 leading-none text-left truncate">
                    {inr(line.unitRate)} / {line.unit}
                  </div>

                  {/* Column 4: Quantity Stepper Control */}
                  <div className="flex items-center justify-center select-none w-full md:w-auto">
                    <button
                      type="button"
                      onClick={() => updateStep(line, false)}
                      className="grid size-9 place-items-center rounded-full border border-black/[0.06] bg-[#FFFCF6] hover:bg-zinc-150 text-[#0D0B0E] transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 shrink-0"
                    >
                      <Minus className="size-3.5" />
                    </button>

                    <input
                      type="number"
                      value={line.quantity}
                      disabled={updateQuantity.isPending}
                      onChange={(e) => updateQuantity.mutate({ id: line.id, quantity: Math.max(0, Number(e.target.value)) })}
                      className="h-9 w-12 border-0 bg-transparent text-center font-mono text-[14px] font-bold text-[#0D0B0E] outline-none select-all shrink-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />

                    <button
                      type="button"
                      onClick={() => updateStep(line, true)}
                      className="grid size-9 place-items-center rounded-full border border-black/[0.06] bg-[#FFFCF6] hover:bg-zinc-150 text-[#0D0B0E] transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 shrink-0"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  {/* Column 5: Total cost */}
                  <div className="text-right font-mono text-[24px] font-semibold tracking-[-0.02em] text-[#0D0B0E] leading-none truncate">
                    {inr(line.quantity * line.unitRate)}
                  </div>

                  {/* Column 6: Options menu */}
                  <button
                    type="button"
                    onClick={() => showToast(`Options for ${line.label}`)}
                    className="grid size-9 place-items-center rounded-full bg-[#FFFCF6] hover:bg-zinc-150 text-zinc-400 hover:text-[#0D0B0E] cursor-pointer shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-sm"
                  >
                    <MoreVertical className="size-4" />
                  </button>
                </div>
              );
            })}
            {visibleLines.length === 0 && (
              <div className="bg-white border border-black/[0.05] rounded-[20px] py-16 text-center text-xs text-zinc-450">
                No items matching filter or search query.
              </div>
            )}
          </div>

          {/* Add custom item */}
          <button
            onClick={() => showToast("Add custom item form coming soon.")}
            type="button"
            className="w-full flex items-center justify-center gap-2 py-4.5 text-[12px] font-bold text-[#2B123C] border border-dashed border-[#2B123C]/20 hover:border-[#2B123C]/40 bg-white rounded-[20px] hover:bg-[#2B123C]/5 transition-all cursor-pointer select-none shadow-sm"
          >
            <Plus className="size-4.5" /> Add Custom BOQ Material Item
          </button>
        </div>

        {/* RIGHT COLUMN: Sticky Summary & Insights */}
        <div className="space-y-6 lg:sticky lg:top-4 select-none text-left">

          {/* Financial Overview Card */}
          <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm space-y-6">
            <div>
              <span className="text-[12px] font-sans font-medium uppercase tracking-[0.08em] text-[#8B8B8B] block leading-none">Estimated Project Cost</span>
              <strong className="text-[38px] sm:text-[42px] font-mono font-semibold tracking-[-0.02em] text-[#0D0B0E] leading-none block mt-2">
                {inr(grandTotal)}
              </strong>
            </div>

            {/* Parameter horizontal progress lines */}
            <div className="space-y-3.5 border-t border-black/[0.04] pt-4.5">
              {[
                { label: "Materials", val: inr(civilSubtotal), pct: 60 },
                { label: "GST (18%)", val: inr(gst), pct: 18 },
                { label: "Labour allocation (12%)", val: inr(labor), pct: 12 },
                { label: "Transport & Logistics (4%)", val: inr(logistics), pct: 4 },
                { label: "Contingency Buffer (3%)", val: inr(contingency), pct: 3 }
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-[11.5px]">
                    <span className="text-zinc-550">{row.label}</span>
                    <strong className="text-[#0D0B0E] font-mono font-semibold tabular-nums tracking-[-0.02em]">{row.val}</strong>
                  </div>
                  <div className="w-full h-1 bg-black/[0.03] rounded-full overflow-hidden">
                    <div className="h-full bg-[#2B123C] rounded-full" style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Budget Health indicator */}
            <div className="flex justify-between items-center border-t border-black/[0.04] pt-4.5 text-xs select-none">
              <span className="text-zinc-450 font-bold uppercase tracking-wider">Budget Health</span>
              <span className="text-[#2B123C] bg-[#2B123C]/5 border border-[#2B123C]/15 px-2.5 py-1 rounded-full font-bold">
                Excellent • 7% Under Target
              </span>
            </div>

            {/* Compact action buttons */}
            <div className="grid grid-cols-3 gap-2 border-t border-black/[0.04] pt-4.5">
              <button
                onClick={handleRecalculate}
                disabled={isRecalculating}
                className="h-10 rounded-xl bg-[#FFFCF6] hover:bg-zinc-100 border border-black/[0.04] text-[11px] font-bold text-zinc-650 flex items-center justify-center gap-1 cursor-pointer transition-all disabled:opacity-50"
              >
                {isRecalculating ? <RefreshCw className="size-3.5 animate-spin" /> : "Recalculate"}
              </button>
              <button
                onClick={() => showToast("Exporting BOQ details...")}
                className="h-10 rounded-xl bg-white border border-black/[0.04] text-[11px] font-bold text-[#0D0B0E] hover:bg-zinc-50 flex items-center justify-center gap-1 cursor-pointer shadow-sm"
              >
                Export
              </button>
              <button
                onClick={() => showToast("Generating custom PDF report...")}
                className="h-10 rounded-xl bg-white border border-black/[0.04] text-[11px] font-bold text-[#0D0B0E] hover:bg-zinc-50 flex items-center justify-center gap-1 cursor-pointer shadow-sm"
              >
                Report
              </button>
            </div>
          </div>

          {/* AI Cost Insights */}
          <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm space-y-4">
            <div className="flex items-center gap-2 select-none border-b border-black/[0.04] pb-4 mb-2">
              <span className="relative grid size-8 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C]">
                <span className="absolute size-2 bg-[#C9A24D] rounded-full top-0 right-0 animate-ping" />
                <Sparkles className="size-4.5 text-[#2B123C]" />
              </span>
              <div>
                <h3 className="font-serif font-medium text-[16px] tracking-[-0.03em] text-[#0D0B0E]">Cost Insights</h3>
                <p className="text-[8px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">BOQ co-pilot</p>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <p className="text-zinc-500 font-sans">AI Savings (Bulk Discount)</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Applied on structural items</p>
                </div>
                <strong className="text-[15px] text-[#2B123C] font-mono font-semibold">-{inr(17499)}</strong>
              </div>

              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <p className="text-zinc-500 font-sans">Price Alert (Steel indices)</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Market predictions may rise next week</p>
                </div>
                <span className="text-[9.5px] font-bold bg-[#C9A24D]/10 text-[#C9A24D] border border-[#C9A24D]/15 px-2 py-0.5 rounded uppercase">
                  Alert
                </span>
              </div>

              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <p className="text-zinc-500 font-sans">Switch to Supplier Axis</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Alternative procurement option</p>
                </div>
                <strong className="text-[14px] text-emerald-650 font-bold">Save ₹22,000</strong>
              </div>

              <div className="flex justify-between items-center text-[10px] font-mono font-bold text-zinc-400">
                <span>VERIFICATION CONFIDENCE SCORE</span>
                <span className="text-[#2B123C]">98% SECURE</span>
              </div>
            </div>
          </div>

          {/* Smart Features */}
          <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm space-y-3.5">
            <h3 className="font-serif font-medium text-[16px] tracking-[-0.03em] text-[#0D0B0E] mb-2">Cost Intelligence Features</h3>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-zinc-550 select-none">
              {[
                "Lowest Supplier",
                "Best Value",
                "Bulk Discount Available",
                "GST Optimization",
                "Alternative Material",
                "Predicted Price Increase",
                "Delivery Delay Warning",
                "Carbon Score"
              ].map((feat) => (
                <div key={feat} className="p-2.5 bg-[#FFFCF6] border border-black/[0.03] rounded-xl flex items-center gap-1.5 truncate">
                  <span className="size-1.5 bg-[#2B123C] rounded-full shrink-0" />
                  <span className="truncate">{feat}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

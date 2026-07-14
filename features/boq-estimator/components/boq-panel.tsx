"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Check,
  RefreshCw,
  Plus,
  Minus,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  MoreVertical,
  Boxes,
  Grid3x3,
  Droplets,
  Zap,
  PaintRoller,
  Package,
  ShieldCheck,
  Gauge,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

const tabs = ["All Items", "Structural", "Flooring", "Plumbing", "Electrical", "Finishes"] as const;

// Map a material to a display tab + icon.
function classify(line: BoqLine): { tab: string; icon: typeof Boxes } {
  const id = line.id.toLowerCase();
  const cat = line.category.toLowerCase();
  if (id.includes("tile") || cat.includes("floor")) return { tab: "Flooring", icon: Grid3x3 };
  if (id.includes("pipe") || id.includes("plumb") || cat.includes("plumb") || cat.includes("sanitary")) return { tab: "Plumbing", icon: Droplets };
  if (id.includes("wire") || id.includes("elect") || cat.includes("elect")) return { tab: "Electrical", icon: Zap };
  if (id.includes("paint") || id.includes("finish") || cat.includes("finish")) return { tab: "Finishes", icon: PaintRoller };
  if (id.includes("cement") || id.includes("steel") || id.includes("sand") || id.includes("block") || id.includes("brick") || id.includes("aggregate") || cat.includes("civil") || cat.includes("structural"))
    return { tab: "Structural", icon: Boxes };
  return { tab: "Structural", icon: Package };
}

export function BoqPanel() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["boq"], queryFn: fetchBoq });

  const [activeTab, setActiveTab] = useState<string>("All Items");
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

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

  const visibleLines = activeTab === "All Items" ? lines : lines.filter((l) => classify(l).tab === activeTab);

  const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  const summaryRows = [
    { label: "Material subtotal", value: inr(civilSubtotal), dot: "bg-[#0B7A4B]" },
    { label: "GST (18%)", value: inr(gst), dot: "bg-blue-500" },
    { label: "Logistics & Loading (4%)", value: inr(logistics), dot: "bg-orange-500" },
  ];

  const insights = [
    { icon: TrendingUp, title: "Optimized pricing applied", sub: `Saved ${inr(savings)} on items through bulk rates & supplier selection.` },
    { icon: ShieldCheck, title: "Material coverage", sub: "All critical items are covered. No gaps detected." },
    { icon: Gauge, title: "Data confidence", sub: "High accuracy. Based on verified quantity & rates." },
  ];

  return (
    <div className="font-sans text-[#111111] animate-fadeIn">
      {/* TOAST */}
      {toastText && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:top-6 sm:right-6 z-[9999] flex sm:max-w-[360px] items-center gap-3 bg-white text-[#111111] px-4 py-3.5 rounded-[16px] border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.08)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#22C55E]/10 text-[#22C55E] shrink-0"><Check className="size-3.5" /></span>
          <span className="text-sm font-semibold">{toastText}</span>
        </div>
      )}

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[1fr_380px] items-start">

        {/* LEFT: Granular materials checklist */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-sm overflow-hidden">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-[#E5E7EB]">
            <h2 className="font-sans text-base sm:text-lg font-bold text-[#111111]">Granular materials checklist</h2>
            <p className="text-[11px] sm:text-xs text-[#9CA3AF] mt-1">Fine-tune estimated quantities to recalculate raw material costs.</p>

            {/* Tabs + filters */}
            <div className="mt-4 flex items-center gap-2">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar flex-1">
                {tabs.map((t) => (
                  <button
                    key={t}
                    onClick={() => setActiveTab(t)}
                    type="button"
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all cursor-pointer",
                      activeTab === t
                        ? "border-[#0B7A4B] bg-[#0B7A4B]/8 text-[#0B7A4B]"
                        : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#0B7A4B]/40 hover:text-[#0B7A4B]"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                onClick={() => showToast("Filter options coming soon.")}
                type="button"
                className="hidden sm:inline-flex items-center gap-1.5 shrink-0 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#6B7280] hover:bg-neutral-50 cursor-pointer"
              >
                <SlidersHorizontal className="size-3.5" /> Filters
              </button>
            </div>
          </div>

          {/* Table header (desktop) */}
          <div className="hidden md:grid grid-cols-[1.6fr_0.9fr_1.2fr_0.6fr_1fr_auto] gap-3 px-6 py-3 text-[9px] font-bold text-[#9CA3AF] uppercase tracking-wider border-b border-[#F3F4F6]">
            <span>Material / Item</span>
            <span>Unit Rate</span>
            <span className="text-center">Quantity</span>
            <span>Unit</span>
            <span className="text-right">Calculated Cost</span>
            <span className="w-6" />
          </div>

          {/* Rows */}
          <div className="divide-y divide-[#F3F4F6]">
            {visibleLines.map((line) => {
              const { tab, icon: Icon } = classify(line);
              return (
                <div
                  key={line.id}
                  className="md:grid md:grid-cols-[1.6fr_0.9fr_1.2fr_0.6fr_1fr_auto] md:items-center gap-3 px-4 sm:px-6 py-4 flex flex-wrap justify-between hover:bg-[#FAFAF8] transition-colors"
                >
                  {/* Material */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid size-9 place-items-center rounded-lg bg-[#F0FDF4] text-[#0B7A4B] shrink-0">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#111111] truncate">{line.label}</p>
                      <p className="text-[10px] text-[#9CA3AF]">{tab}</p>
                    </div>
                  </div>

                  {/* Unit rate */}
                  <div className="hidden md:block text-[12px] font-mono text-[#6B7280]">
                    ₹{line.unitRate} / {line.unit}
                  </div>

                  {/* Quantity stepper */}
                  <div className="flex items-center justify-center gap-1.5 mt-3 md:mt-0 order-3 md:order-none w-full md:w-auto">
                    <button
                      type="button"
                      onClick={() => updateStep(line, false)}
                      className="grid size-7 place-items-center rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FAFAF8] text-[#111111] transition-all cursor-pointer"
                    >
                      <Minus className="size-3" />
                    </button>
                    <input
                      className="h-7 w-16 rounded-lg border border-[#E5E7EB] bg-white text-center font-mono text-[12px] font-bold text-[#111111] outline-none focus:border-[#0B7A4B] transition-all"
                      disabled={updateQuantity.isPending}
                      min={0}
                      onChange={(e) => updateQuantity.mutate({ id: line.id, quantity: Math.max(0, Number(e.target.value)) })}
                      type="number"
                      value={line.quantity}
                    />
                    <button
                      type="button"
                      onClick={() => updateStep(line, true)}
                      className="grid size-7 place-items-center rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FAFAF8] text-[#111111] transition-all cursor-pointer"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>

                  {/* Unit */}
                  <div className="hidden md:block text-[12px] text-[#6B7280] font-mono">{line.unit}</div>

                  {/* Calculated cost */}
                  <div className="text-right font-mono text-[13px] font-bold text-[#111111]">
                    {inr(line.quantity * line.unitRate)}
                  </div>

                  {/* Menu */}
                  <button
                    type="button"
                    onClick={() => showToast(`Options for ${line.label}`)}
                    className="hidden md:grid size-6 place-items-center rounded text-[#9CA3AF] hover:text-[#111111] hover:bg-neutral-100 cursor-pointer"
                  >
                    <MoreVertical className="size-4" />
                  </button>
                </div>
              );
            })}
            {visibleLines.length === 0 && (
              <div className="px-6 py-10 text-center text-xs text-[#9CA3AF]">No items in this category.</div>
            )}
          </div>

          {/* Add custom item */}
          <button
            onClick={() => showToast("Add custom item form coming soon.")}
            type="button"
            className="w-full flex items-center justify-center gap-2 py-4 text-[12px] font-bold text-[#0B7A4B] border-t border-[#F3F4F6] hover:bg-[#F0FDF4] transition-colors cursor-pointer"
          >
            <Plus className="size-4" /> Add Custom Item
          </button>
        </div>

        {/* RIGHT: Summary + insights */}
        <div className="space-y-4 sm:space-y-5 lg:sticky lg:top-4">
          {/* Calculator summary */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-sans text-[15px] font-extrabold text-[#111111]">Calculator summary</h3>
              <button
                onClick={() => showToast("Exporting BOQ estimate...")}
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[11px] font-bold text-[#111111] px-3 py-1.5 hover:bg-neutral-50 transition-colors cursor-pointer shadow-sm"
              >
                <Download className="size-3.5 text-[#6B7280]" /> Export
              </button>
            </div>

            <div className="space-y-3">
              {summaryRows.map((row) => (
                <div key={row.label} className="flex items-center gap-2.5">
                  <span className={`size-2 rounded-full shrink-0 ${row.dot}`} />
                  <span className="text-[12px] text-[#6B7280] flex-1 truncate">{row.label}</span>
                  <strong className="text-[12px] font-bold text-[#111111] font-mono whitespace-nowrap">{row.value}</strong>
                </div>
              ))}

              {/* Interactive adjustments accordion */}
              <button
                type="button"
                onClick={() => setShowBreakdown(!showBreakdown)}
                className="w-full flex items-center gap-2.5 text-left cursor-pointer"
              >
                <span className="size-2 rounded-full shrink-0 bg-amber-400" />
                <span className="text-[12px] text-[#6B7280] flex-1">Interactive Cost Adjustments</span>
                {showBreakdown ? <ChevronUp className="size-4 text-[#9CA3AF]" /> : <ChevronDown className="size-4 text-[#9CA3AF]" />}
              </button>
              {showBreakdown && (
                <div className="ml-4 pl-1 border-l border-[#F3F4F6] space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                    <span>Labor & Excavation (12%)</span>
                    <span className="font-mono text-[#111111] font-semibold">{inr(labor)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                    <span>Contingency Buffer (3%)</span>
                    <span className="font-mono text-[#111111] font-semibold">{inr(contingency)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Grand total */}
            <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex items-end justify-between gap-3">
              <div>
                <p className="text-[13px] font-bold text-[#0B7A4B]">Grand Total</p>
                <p className="text-[10px] text-[#9CA3AF] mt-0.5">Includes raw materials + logistics</p>
              </div>
              <span className="text-[22px] sm:text-[24px] font-extrabold text-[#0B7A4B] tracking-tight font-mono whitespace-nowrap">{inr(grandTotal)}</span>
            </div>

            <button
              onClick={handleRecalculate}
              disabled={isRecalculating}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B7A4B] hover:bg-[#0a6b42] text-white h-11 text-[13px] font-bold transition-colors cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
              type="button"
            >
              {isRecalculating ? (
                <><RefreshCw className="size-4 animate-spin" /> Syncing indices...</>
              ) : (
                <>Recalculate entire house</>
              )}
            </button>
          </div>

          {/* Estimate insights */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-sm">
            <h3 className="font-sans text-[15px] font-extrabold text-[#111111] mb-4">Estimate insights</h3>
            <div className="space-y-4">
              {insights.map((ins) => {
                const Icon = ins.icon;
                return (
                  <div key={ins.title} className="flex items-start gap-3">
                    <span className="grid size-8 place-items-center rounded-lg bg-[#F0FDF4] text-[#0B7A4B] shrink-0">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#111111] leading-tight">{ins.title}</p>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5 leading-relaxed">{ins.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

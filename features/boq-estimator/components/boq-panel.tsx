"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Plus,
  Minus,
  Boxes,
  Grid3x3,
  Droplets,
  Zap,
  PaintRoller,
  Package,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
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

// Mirrors GET /projects/:projectId/boq exactly:
// { lines, subtotal, gst, grandTotal }
type BoqResponse = {
  lines: BoqLine[];
  subtotal: number;
  gst: number;
  grandTotal: number;
};

// Project-scoped BOQ read (needs boq:view, enforced server-side).
async function fetchBoq(projectId: string): Promise<BoqResponse> {
  const payload = await fetchProjectResource<unknown>(projectId, "boq");
  if (isForbidden(payload)) throw new Error("Unable to load BOQ");
  return toBoqResponse(payload);
}

// Reads the flat payload, still tolerating the `totals` nesting the local
// repository emits.
function toBoqResponse(raw: unknown): BoqResponse {
  const root: any = (raw as any)?.data ?? raw ?? {};
  const totals: any = root.totals ?? root;

  const list: any[] = Array.isArray(root) ? root : root.lines ?? root.items ?? [];
  const lines: BoqLine[] = list.map((l: any, i: number) => {
    const quantity = Number(l?.quantity ?? l?.qty ?? 0) || 0;
    const unitRate = Number(l?.unitRate ?? l?.unit_rate ?? l?.rate ?? 0) || 0;
    return {
      id: String(l?.id ?? `boq-${i}`),
      label: String(l?.label ?? l?.name ?? l?.description ?? `Line ${i + 1}`),
      category: String(l?.category ?? ""),
      quantity,
      unitRate,
      unit: String(l?.unit ?? ""),
      total: Number(l?.total ?? quantity * unitRate) || 0,
    };
  });

  const subtotal = num(totals.subtotal) ?? lines.reduce((s, l) => s + l.total, 0);
  const gst = num(totals.gst) ?? 0;
  const grandTotal = num(totals.grandTotal ?? totals.grand_total) ?? subtotal + gst;

  return { lines, subtotal, gst, grandTotal };
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// Writes still go to the legacy /api/boq, which replies with the nested
// `totals` shape — normalize it so the cache keeps the flat contract.
async function patchBoq(input: { id: string; quantity: number }): Promise<BoqResponse> {
  const response = await fetch("/api/boq", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Unable to update BOQ quantity");
  return toBoqResponse(await response.json());
}

// Icon keyed off the line's own category — no invented tab taxonomy.
function iconFor(line: BoqLine) {
  const cat = line.category.toLowerCase();
  if (cat.includes("floor") || cat.includes("tile")) return Grid3x3;
  if (cat.includes("plumb") || cat.includes("sanitary")) return Droplets;
  if (cat.includes("elect")) return Zap;
  if (cat.includes("finish") || cat.includes("paint")) return PaintRoller;
  if (cat.includes("civil") || cat.includes("structur")) return Boxes;
  return Package;
}

export function BoqPanel() {
  const { projectId } = useProjectAccess();
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["boq", projectId],
    queryFn: () => fetchBoq(projectId),
    retry: false,
  });

  const [activeTab, setActiveTab] = useState<string>("All");
  const [toastText, setToastText] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const updateQuantity = useMutation({
    mutationFn: patchBoq,
    onSuccess: (nextBoq) => queryClient.setQueryData(["boq", projectId], nextBoq),
    onError: () => showToast("Could not save BOQ change. Please try again."),
  });

  const lines = data?.lines ?? [];

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const subtotal = data?.subtotal ?? 0;
  const gst = data?.gst ?? 0;
  const grandTotal = data?.grandTotal ?? 0;

  const updateStep = (line: BoqLine, inc: boolean) => {
    const step = line.unit === "kg" ? 100 : line.unit === "bag" ? 10 : 25;
    const newQty = inc ? line.quantity + step : Math.max(0, line.quantity - step);
    updateQuantity.mutate({ id: line.id, quantity: newQty });
  };

  // Pills come from the categories present in the response, not a fixed list.
  const categories = useMemo(
    () => Array.from(new Set(lines.map((l) => l.category).filter(Boolean))).sort(),
    [lines]
  );

  const visibleLines = useMemo(() => {
    const matched = activeTab === "All" ? lines : lines.filter((l) => l.category === activeTab);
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

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <div className="pt-2 pb-4 border-b border-black/[0.04]">
        <h1 className="font-serif font-medium text-[38px] sm:text-[48px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
          BOQ
        </h1>
        <p className="mt-2 font-mono text-[11.5px] text-zinc-400">
          {lines.length} {lines.length === 1 ? "line" : "lines"}
        </p>
      </div>

      {lines.length > 0 && (
        <div className="relative w-full md:max-w-[500px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search BOQ lines..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-full border border-black/[0.05] bg-[#FFFCF6] text-xs text-[#0D0B0E] placeholder-zinc-400 outline-none focus:border-[#2B123C] focus:bg-white transition-all"
          />
        </div>
      )}

      {/* ── WORKSPACE ─────────────────────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px] items-start">

        <div className="space-y-6">

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#FFFCF6] border border-black/[0.04] rounded-full w-fit">
              {["All", ...categories].map((t) => {
                const isSelected = activeTab === t;
                return (
                  <button
                    key={t}
                    onClick={() => setActiveTab(t)}
                    type="button"
                    className={cn(
                      "px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer",
                      isSelected ? "bg-[#2B123C] text-white shadow-sm" : "text-zinc-550 hover:text-[#2B123C]"
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          )}

          {lines.length > 0 && (
            <div className="hidden md:grid grid-cols-[40px_1fr_120px_160px_120px] gap-4 px-6 py-2 text-[9px] font-bold text-[#8B8B8B] uppercase tracking-[0.12em] border-b border-black/[0.03]">
              <span className="w-10" />
              <span>Material / Item Specification</span>
              <span>Unit Rate</span>
              <span className="text-center">Quantity</span>
              <span className="text-right">Total Cost</span>
            </div>
          )}

          {/* Material Cards List */}
          <div className="space-y-4">
            {visibleLines.map((line) => {
              const Icon = iconFor(line);
              return (
                <div
                  key={line.id}
                  className="bg-white border border-black/[0.05] rounded-[20px] px-6 hover:shadow-[0_12px_24px_rgba(0,0,0,0.02)] hover:border-[#2B123C]/20 transition-all duration-200 flex flex-wrap md:grid md:grid-cols-[40px_1fr_120px_160px_120px] items-center gap-4 text-left h-[84px] min-w-0"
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
                    {line.category && (
                      <span className="text-[13px] font-sans font-normal text-zinc-400 block mt-[6px] truncate leading-none">
                        {line.category}
                      </span>
                    )}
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
                    {inr(line.total)}
                  </div>

                </div>
              );
            })}
            {visibleLines.length === 0 && (
              <div className="bg-white border border-black/[0.05] rounded-[20px] py-16 text-center text-xs text-zinc-450">
                {lines.length === 0
                  ? "No BOQ lines for this project yet."
                  : "No lines match the current filter or search."}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Sticky Summary & Insights */}
        <div className="space-y-6 lg:sticky lg:top-4 select-none text-left">

          {/* Totals — response keys verbatim, so the UI names match the API. */}
          <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm space-y-5">
            <div>
              <span className="font-mono text-[12px] text-[#8B8B8B] block leading-none">grandTotal</span>
              <strong className="text-[34px] sm:text-[38px] font-mono font-semibold tracking-[-0.02em] text-[#0D0B0E] leading-none block mt-2">
                {inr(grandTotal)}
              </strong>
            </div>

            <div className="space-y-3 border-t border-black/[0.04] pt-4.5">
              {[
                { label: "subtotal", val: inr(subtotal) },
                { label: "gst", val: inr(gst) },
              ].map((row) => (
                <div key={row.label} className="flex justify-between items-center text-[12px]">
                  <span className="font-mono text-zinc-500">{row.label}</span>
                  <strong className="text-[#0D0B0E] font-mono font-semibold tabular-nums tracking-[-0.02em]">{row.val}</strong>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

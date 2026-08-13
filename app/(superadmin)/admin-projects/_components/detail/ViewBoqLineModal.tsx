"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ClipboardList } from "lucide-react";
import type { BoqLine } from "@/lib/projects";
import { money, num } from "./boq-form";

// Read-only detail view. Everything shown comes from the BOQ response — no
// fields beyond what GET .../boq returns, so columns the backend doesn't send
// read "—" here too.
// Closed by the corner X, Escape, or an overlay click — no footer actions.
export default function ViewBoqLineModal({
  open, line, onClose,
}: {
  open: boolean;
  line: BoqLine | null;
  onClose: () => void;
}) {
  // Rendered into document.body, escaping .dashboard-portal — its persisted
  // animation transform would otherwise make `fixed` resolve to it rather than
  // the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !mounted || !line) return null;

  const taxable = line.taxableInr ?? line.totalInr;
  const wasted = line.effectiveQuantity !== line.quantity;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="BOQ line details"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[860px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
        {/* Warm top-edge glow, matching the other admin modals. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] hover:bg-white/[0.06] hover:text-[#EDE7DE] transition-colors cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {/* Title and the headline figure share the top row, so the amount
              costs no vertical space of its own. */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 pr-12">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                <ClipboardList className="size-[21px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-[Canela,serif] text-[19px] font-semibold leading-tight text-white!">
                  {line.material}
                </h2>
                <p className="mt-0.5 flex items-center gap-2 text-[12px] text-white/45">
                  <span className="capitalize">{line.category}</span>
                  {line.status && (
                    <>
                      <span aria-hidden>·</span>
                      <span className={line.status.toLowerCase() === "approved" ? "text-[#22C55E]" : "text-[#FB923C]"}>
                        {line.status.charAt(0) + line.status.slice(1).toLowerCase()}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[11.5px] uppercase tracking-wide text-white/45">Taxable amount</p>
              <p className="mt-0.5 font-[Canela,serif] text-[26px] font-bold leading-none text-[#C9A24D]">
                {money(taxable)}
              </p>
            </div>
          </div>

          {/* The build-up reads left to right: what was ordered, at what rate,
              and the adjustments that land on the taxable figure. */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Quantity" value={num(line.quantity)} sub={line.unit} />
            <Stat
              label="Billed qty"
              value={wasted ? num(line.effectiveQuantity) : num(line.quantity)}
              sub={wasted ? `after ${line.wastagePercent}% wastage` : line.unit}
            />
            <Stat label="Unit rate" value={money(line.unitRateInr)} />
            <Stat label="Base amount" value={money(line.baseInr)} />
            <Stat
              label={`Margin ${line.marginPercent}%`}
              value={line.marginInr > 0 ? `+${money(line.marginInr).slice(1)}` : "—"}
              tone={line.marginInr > 0 ? "up" : undefined}
            />
            <Stat
              label={`Discount ${line.discountPercent}%`}
              value={line.discountInr > 0 ? `−${money(line.discountInr).slice(1)}` : "—"}
              tone={line.discountInr > 0 ? "down" : undefined}
            />
          </div>

          {/* Everything else the response carries, so nothing is hidden.
              Identifiers and audit fields sit last — reference material rather
              than figures. */}
          <dl className="mt-3 grid grid-cols-1 gap-x-8 rounded-xl border border-white/[0.06] bg-[#131211] px-4 py-1 sm:grid-cols-2">
            <Row label="Type" value={line.type} />
            <Row label="Unit" value={line.unit} />
            <Row label="HSN/SAC" value={line.hsnSac ?? "—"} />
            <Row label="Supplier" value={line.supplier ?? "—"} />
            <Row label="Wastage" value={`${line.wastagePercent}%`} />
            <Row label="Margin" value={`${line.marginPercent}%`} />
            <Row label="Discount" value={`${line.discountPercent}%`} />
            <Row label="Line GST" value={line.gstInr === undefined ? "—" : money(line.gstInr)} />
            <Row label="Position" value={line.sortOrder === undefined ? "—" : `#${line.sortOrder}`} />
            <Row
              label="Calculation version"
              value={line.calculationVersion === undefined ? "—" : `v${line.calculationVersion}`}
            />
            <Row label="Created" value={stamp(line.createdAt)} />
            <Row label="Last updated" value={stamp(line.updatedAt)} />
          </dl>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ISO timestamp → "12 Aug 2026, 5:30 PM". Unparseable or absent reads "—".
function stamp(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}

// One figure in the build-up strip.
function Stat({ label, value, sub, tone }: {
  label: string; value: string; sub?: string; tone?: "up" | "down";
}) {
  // Cost-to-the-customer reading, not an accounting one: margin adds to what
  // they pay (red), a discount takes off it (green).
  const color = tone === "up" ? "text-[#F87171]" : tone === "down" ? "text-[#4ADE80]" : "text-white";
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.06] bg-[#131211] px-3.5 py-3">
      <p className="truncate text-[11.5px] text-white/45">{label}</p>
      <p className={`mt-1 truncate text-[15px] font-semibold tabular-nums ${color}`}>{value}</p>
      {sub && <p className="mt-0.5 truncate text-[11px] text-white/35">{sub}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-white/[0.06] py-2.5 last:border-0">
      <dt className="shrink-0 text-[12.5px] text-white/55">{label}</dt>
      <dd className="min-w-0 break-all text-right text-[13px] font-semibold text-[#F3EEE6]">
        {value}
      </dd>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarClock, CalendarOff, Loader2, Percent, Receipt, XCircle } from "lucide-react";
import { dateLabel, isCurrent, ratePercentLabel, type GstRateRow } from "./gst-data";

export default function GstRateDetailModal({
  rate, loading, error, onClose,
}: {
  rate: GstRateRow | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}) {
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const open = rate !== null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!rate || !mounted) return null;

  const live = isCurrent(rate);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={`GST rate: ${rate.hsnSacCode}`}
    >
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-3xl bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-[#C9A24D]/25 animate-[fadeIn_0.15s_ease-out]">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/45 to-transparent" />

        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold leading-none text-white!">
            GST rate details
          </h2>
          <div className="flex items-center gap-2">
            {/* The row's data shows immediately, so this marks the refresh from
                GET /gst-rates/{id} rather than blanking the panel. */}
            {loading && <Loader2 className="size-4 animate-spin text-[#C9A24D]" />}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-7 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] cursor-pointer"
            >
              <XCircle className="size-[18px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4 px-5 py-5">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-[#E5C158] ring-1 ring-white/10">
              <Receipt className="size-[19px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-mono text-[19px] font-bold leading-tight text-white!">
                {rate.hsnSacCode}
              </h3>
              <p className="mt-0.5 truncate text-[12px] text-white/45" title={rate.id}>
                {rate.id}
              </p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                live
                  ? "border-[#22C55E]/35 bg-[#22C55E]/10 text-[#22C55E]"
                  : "border-white/15 bg-white/[0.04] text-white/50"
              }`}
            >
              {live ? "Current" : "Superseded"}
            </span>
          </div>

          {error && (
            <p className="rounded-xl border border-[#F04438]/30 bg-[#F04438]/10 px-3.5 py-2.5 text-[12.5px] font-medium text-[#F87171]">
              {error}
            </p>
          )}

          <div className="grid gap-3.5 sm:grid-cols-3">
            <MetaTile
              icon={<Percent className="size-[17px]" strokeWidth={1.75} />}
              label="Rate"
              value={ratePercentLabel(rate.ratePercent)}
            />
            <MetaTile
              icon={<CalendarClock className="size-[17px]" strokeWidth={1.75} />}
              label="Effective from"
              value={dateLabel(rate.effectiveFrom) ?? "Not recorded"}
              muted={!rate.effectiveFrom}
            />
            <MetaTile
              icon={<CalendarOff className="size-[17px]" strokeWidth={1.75} />}
              label="Closed on"
              value={dateLabel(rate.effectiveTo) ?? "Still in force"}
              muted={!rate.effectiveTo}
            />
          </div>

          <p className="rounded-2xl border border-white/[0.07] bg-[#131211] px-4 py-3.5 text-[12.5px] leading-relaxed text-white/60">
            {live
              ? "This is the rate currently applied to this code. Recording a new rate will close this entry and start a new one."
              : "This entry is historical - a newer rate has replaced it. It's kept so past invoices stay reproducible."}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function MetaTile({
  icon, label, value, muted,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  /** Dims the value when it's a placeholder rather than real data. */
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#131211] px-3.5 py-3">
      <span className={`grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] ring-1 ring-white/[0.08] ${muted ? "text-[#6B655E]" : "text-[#C9A24D]"}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] text-white/50">{label}</p>
        <p className={`truncate text-[13px] font-semibold ${muted ? "text-white/35" : "text-white!"}`}>
          {value}
        </p>
      </div>
    </div>
  );
}

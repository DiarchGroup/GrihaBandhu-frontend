"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, Package, Receipt, Ruler, Tag, Truck, Wallet, XCircle } from "lucide-react";
import { categoryLabel, type MaterialRow } from "./materials-data";

export default function MaterialDetailModal({
  material, supplier, loading, error, onClose,
}: {
  material: MaterialRow | null;
  /** Resolved supplier name, or null when unset/unresolvable. */
  supplier: string | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}) {
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const open = material !== null;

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

  if (!material || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={`Material: ${material.name}`}
    >
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-3xl bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-[#C9A24D]/25 animate-[fadeIn_0.15s_ease-out]">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/45 to-transparent" />

        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold leading-none text-white!">
            Material details
          </h2>
          <div className="flex items-center gap-2">
            {/* The row's data shows immediately, so this marks the refresh from
                GET /materials/{id} rather than blanking the panel. */}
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
              <Package className="size-[19px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-[Canela,serif] text-[19px] font-bold leading-tight text-white!">
                {material.name}
              </h3>
              <p className="mt-0.5 truncate text-[12px] text-white/45" title={material.id}>
                {material.id}
              </p>
            </div>
            {material.selected && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#22C55E]/35 bg-[#22C55E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#22C55E]">
                <Check className="size-3.5" strokeWidth={2.5} /> Selected
              </span>
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-[#F04438]/30 bg-[#F04438]/10 px-3.5 py-2.5 text-[12.5px] font-medium text-[#F87171]">
              {error}
            </p>
          )}

          <div className="grid gap-3.5 sm:grid-cols-3">
            <MetaTile
              icon={<Tag className="size-[17px]" strokeWidth={1.75} />}
              label="Category"
              value={categoryLabel(material.category)}
            />
            <MetaTile
              icon={<Ruler className="size-[17px]" strokeWidth={1.75} />}
              label="Unit"
              value={material.unit}
            />
            <MetaTile
              icon={<Wallet className="size-[17px]" strokeWidth={1.75} />}
              label="Rate"
              value={
                material.rateInr > 0
                  ? `₹${material.rateInr.toLocaleString("en-IN")} / ${material.unit}`
                  : "—"
              }
            />
          </div>

          {/* GST and sourcing — separate from the pricing tiles above. */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <MetaTile
              icon={<Receipt className="size-[17px]" strokeWidth={1.75} />}
              label="HSN / SAC code"
              value={material.hsnSacCode ?? "Not set"}
              muted={!material.hsnSacCode}
            />
            <MetaTile
              icon={<Truck className="size-[17px]" strokeWidth={1.75} />}
              label="Supplier"
              value={supplier ?? "Not assigned"}
              muted={!supplier}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="text-[12.5px] font-medium text-white/70">Description</p>
            <div className="min-h-[76px] rounded-2xl border border-white/[0.07] bg-[#131211] px-4 py-3.5">
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-white/80">
                {material.description ?? "No description for this material."}
              </p>
            </div>
          </div>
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
        <p
          className={`truncate text-[13px] font-semibold ${muted ? "text-white/35" : "text-white!"}`}
          title={muted ? undefined : value}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

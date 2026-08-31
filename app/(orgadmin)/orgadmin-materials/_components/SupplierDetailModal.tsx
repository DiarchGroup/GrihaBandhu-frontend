"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Truck, XCircle } from "lucide-react";
import type { SupplierRow } from "./suppliers-data";

export default function SupplierDetailModal({
  supplier, loading, error, onClose,
}: {
  supplier: SupplierRow | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}) {
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const open = supplier !== null;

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

  if (!supplier || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={`Supplier: ${supplier.name}`}
    >
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-3xl bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-[#C9A24D]/25 animate-[fadeIn_0.15s_ease-out]">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/45 to-transparent" />

        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold leading-none text-white!">
            Supplier details
          </h2>
          <div className="flex items-center gap-2">
            {/* The row's data shows immediately, so this marks the refresh from
                GET /suppliers/{id} rather than blanking the panel. */}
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
              <Truck className="size-[19px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-[Canela,serif] text-[19px] font-bold leading-tight text-white!">
                {supplier.name}
              </h3>
              <p className="mt-0.5 truncate text-[12px] text-white/45" title={supplier.id}>
                {supplier.id}
              </p>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[#F04438]/30 bg-[#F04438]/10 px-3.5 py-2.5 text-[12.5px] font-medium text-[#F87171]">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <p className="text-[12.5px] font-medium text-white/70">Contact info</p>
            <div className="min-h-[76px] rounded-2xl border border-white/[0.07] bg-[#131211] px-4 py-3.5">
              {supplier.contactInfo ? (
                // Free text, so newlines are preserved and any phone/email in it
                // is linkified line by line.
                <div className="flex flex-col gap-1">
                  {supplier.contactInfo.split("\n").map((line, i) => (
                    <ContactLine key={i} line={line} />
                  ))}
                </div>
              ) : (
                <p className="text-[13px] leading-relaxed text-white/40">
                  No contact details on file for this supplier.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A phone line: digits, spaces, +, -, (), and at least 6 digits overall.
const PHONE_RE = /^[+\d][\d\s\-()]{5,}$/;

// One line of the free-text blob. A line that is exactly an email or a phone
// number becomes a link; anything else renders as plain text.
function ContactLine({ line }: { line: string }) {
  const text = line.trim();
  if (!text) return <span className="h-2" aria-hidden />;

  const href = EMAIL_RE.test(text)
    ? `mailto:${text}`
    : PHONE_RE.test(text) && (text.match(/\d/g) ?? []).length >= 6
      ? `tel:${text.replace(/[\s()-]/g, "")}`
      : null;

  if (!href) {
    return <p className="text-[13px] leading-relaxed text-white/80">{text}</p>;
  }
  return (
    <a
      href={href}
      className="w-fit text-[13px] leading-relaxed text-white/90 underline-offset-2 hover:text-[#E5C158] hover:underline"
    >
      {text}
    </a>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Receipt } from "lucide-react";
import type { PaymentInstallment } from "@/lib/projects";
import { inr } from "./data";

const STATUS_LABEL: Record<PaymentInstallment["status"], string> = {
  paid: "Paid",
  due: "Due now",
  upcoming: "Upcoming",
};

const STATUS_STYLES: Record<PaymentInstallment["status"], string> = {
  paid: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/25",
  due: "bg-[#3B82F6]/10 text-[#60A5FA] ring-[#3B82F6]/30",
  upcoming: "bg-white/[0.05] text-white/45 ring-white/[0.10]",
};

const STATUS_DOT: Record<PaymentInstallment["status"], string> = {
  paid: "bg-[#22C55E]",
  due: "bg-[#60A5FA]",
  upcoming: "bg-white/40",
};

// Read-only detail view. Everything shown comes from the schedule response —
// no fields beyond what GET .../payments returns.
// Closed by the corner X, Escape, or an overlay click — no footer actions.
export default function ViewMilestoneModal({
  open, installment, onClose,
}: {
  open: boolean;
  installment: PaymentInstallment | null;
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

  if (!open || !mounted || !installment) return null;

  const status = installment.status;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Milestone details"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[480px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
        {/* Warm top-edge glow, matching the other admin modals. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] hover:bg-white/[0.06] hover:text-[#EDE7DE] transition-colors cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-5 pb-6 sm:p-6">
          <div className="mb-6 flex items-center gap-3 pr-12">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
              <Receipt className="size-[21px]" strokeWidth={1.75} />
            </span>
            <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white!">
              Milestone details
            </h2>
          </div>

          {/* The amount leads — it's what the row is about. */}
          <div className="mb-5 rounded-xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-5 py-4">
            <p className="text-[12px] text-white/55">Amount</p>
            <p className="mt-1 font-[Canela,serif] text-[26px] font-bold leading-none text-white!">
              {inr(installment.amount)}
            </p>
          </div>

          <dl className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#131211] px-4">
            <Row label="Installment" value={installment.title} />
            <Row label="Due date" value={installment.date} />
            <div className="flex items-center justify-between gap-6 py-3">
              <dt className="text-[12.5px] text-white/55">Status</dt>
              <dd>
                <span className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${STATUS_STYLES[status]}`}>
                  <span className={`size-1.5 rounded-full ${STATUS_DOT[status]}`} />
                  {STATUS_LABEL[status]}
                </span>
              </dd>
            </div>
            {/* The backend id — what API calls and support requests are keyed on. */}
            {installment.id && <Row label="Milestone ID" value={installment.id} mono />}
          </dl>
        </div>

      </div>
    </div>,
    document.body,
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <dt className="shrink-0 text-[12.5px] text-white/55">{label}</dt>
      <dd className={`min-w-0 break-all text-right text-[13px] font-semibold text-[#F3EEE6] ${mono ? "font-mono text-[11.5px]" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

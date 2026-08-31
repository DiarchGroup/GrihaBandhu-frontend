"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Wallet, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import SelectField from "@/components/ui/select-field";
import {
  createPaymentIntent,
  type PaymentInstallment,
  type NewPaymentIntentPayload,
  type PaymentIntent,
  type PaymentMethod,
} from "@/lib/projects";
import { inr } from "./data";

// The DTO's enum, in the order the desk actually uses them.
const METHOD_OPTIONS = [
  { value: "upi", label: "UPI" },
  { value: "neft", label: "NEFT" },
  { value: "emi", label: "EMI" },
  { value: "cash", label: "Cash" },
];

export default function RequestPaymentModal({
  open, projectId, installment, onClose, onCreated,
}: {
  open: boolean;
  projectId: string;
  // The row the request is raised against. Null falls back to whichever
  // milestone the backend considers due.
  installment: PaymentInstallment | null;
  onClose: () => void;
  // Handed the created intent — its id is what the confirm endpoint needs, and
  // there's no GET for intents, so the caller has to hold on to it.
  onCreated?: (intent: PaymentIntent) => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Rendered into document.body, escaping .dashboard-portal — its persisted
  // animation transform would otherwise make `fixed` resolve to it rather than
  // the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setMethod("upi");
    setSubmitting(false);
    setError(null);
  }, [open]);

  // Escape closes, matching the overlay click — but not mid-submit, which would
  // orphan an in-flight POST.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  if (!open || !mounted) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    const payload: NewPaymentIntentPayload = { method };
    // Omitted when the row carries no id, so the backend picks the due one.
    if (installment?.id) payload.milestoneId = installment.id;

    try {
      const intent = await createPaymentIntent(projectId, payload);
      setSubmitting(false);
      onCreated?.(intent);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Request payment"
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            <div className="mb-6 flex items-center gap-3 pr-12">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                <Wallet className="size-[21px]" strokeWidth={1.75} />
              </span>
              <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white!">
                Request payment
              </h2>
            </div>

            {/* What's being collected. Read-only: the amount and milestone come
                from the schedule, and this form can't change either. */}
            <dl className="mb-5 divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#131211] px-4">
              <Row label="Milestone" value={installment?.title ?? "Current due milestone"} />
              {installment && (
                <>
                  <Row label="Due date" value={installment.date} />
                  <Row label="Amount" value={inr(installment.amount)} gold />
                </>
              )}
            </dl>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-white/85">
                Payment method <span className="text-[#F04438]">*</span>
              </label>
              <SelectField
                value={method}
                onChange={(v) => setMethod(v as PaymentMethod)}
                options={METHOD_OPTIONS}
                ariaLabel="Payment method"
              />
            </div>
          </div>

          {/* No flex-wrap: an error long enough to fill the row would otherwise
              push the buttons onto their own line and shift the actions. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-5 pb-5 pt-1 sm:px-6">
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F87171]">{error}</p>
            )}
            <div className="flex shrink-0 items-center gap-3">
              <Button
                type="button" variant="ghost"
                onClick={onClose}
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/[0.09] bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#C4BCB2] transition-colors hover:bg-[#282626] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[#15803D] px-[22px] text-[14px] font-semibold text-white transition-colors hover:bg-[#166F38] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Request Payment
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Row({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <dt className="text-[12.5px] text-white/55">{label}</dt>
      <dd className={`text-[13px] font-semibold ${gold ? "text-[#C9A24D]" : "text-[#F3EEE6]"}`}>
        {value}
      </dd>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Pencil, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import SelectField from "@/components/ui/select-field";
import {
  updatePaymentMilestone,
  type PaymentInstallment,
  type UpdatePaymentMilestonePayload,
} from "@/lib/projects";

// Numeric fields are kept as strings while typing and coerced on submit.
type MilestoneDraft = {
  label: string;
  dateLabel: string;
  amountInr: string;
  status: "Due" | "Locked";
};

// The DTO's enum. "Paid" isn't settable here — that state comes from confirming
// a payment, not from editing the schedule.
const STATUS_OPTIONS = [
  { value: "Locked", label: "Locked" },
  { value: "Due", label: "Due now" },
];

// A row already Paid maps to neither enum value, so the dropdown opens on
// Locked. Submitting then leaves status out unless it's actually changed.
function draftFrom(ms: PaymentInstallment): MilestoneDraft {
  return {
    label: ms.title,
    dateLabel: ms.date === "-" ? "" : ms.date,
    amountInr: ms.amount ? String(ms.amount) : "",
    status: ms.status === "due" ? "Due" : "Locked",
  };
}

export default function EditMilestoneModal({
  open, projectId, installment, onClose, onSaved,
}: {
  open: boolean;
  projectId: string;
  // The row being edited. Its id is the PATCH target.
  installment: PaymentInstallment | null;
  onClose: () => void;
  // Refetches the schedule so the edit shows in the table.
  onSaved?: () => void;
}) {
  const [form, setForm] = useState<MilestoneDraft | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  // Rendered into document.body, escaping .dashboard-portal — its persisted
  // animation transform would otherwise make `fixed` resolve to it rather than
  // the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open || !installment) return;
    setForm(draftFrom(installment));
    setSubmitting(false);
    setError(null);
    const t = setTimeout(() => firstFieldRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open, installment]);

  // Escape closes, matching the overlay click — but not mid-submit, which would
  // orphan an in-flight PATCH.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  // No id means no PATCH target; the caller disables Edit for those rows, and
  // bailing here keeps that from becoming a request to an undefined path.
  if (!open || !mounted || !installment?.id || !form) return null;
  const milestoneId = installment.id;

  const set = (k: keyof MilestoneDraft) => (v: string) =>
    setForm((f) => (f ? { ...f, [k]: v } : f));

  // Settled milestones hide the status control entirely — the DTO's enum has no
  // "Paid", so there's no value the form could send that wouldn't downgrade it.
  const paid = installment.status === "paid";

  const original = draftFrom(installment);
  // amountInr has a minimum of 1, so a cleared or zeroed amount isn't valid.
  const amount = Number(form.amountInr);
  const amountOk = Number.isFinite(amount) && amount >= 1;
  // These three can be edited but not emptied — the stored value has to go
  // somewhere, and "" fails the DTO.
  const filled = form.label.trim() !== "" && form.dateLabel.trim() !== "" && amountOk;
  // Status is excluded when paid — its control is hidden, so it can't be what
  // the user changed, and it's never sent for those rows.
  const dirty = (Object.keys(form) as (keyof MilestoneDraft)[])
    .filter((k) => !(paid && k === "status"))
    .some((k) => form[k].trim() !== original[k].trim());
  const isValid = filled && dirty;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting || !form) return;
    setSubmitting(true);
    setError(null);

    // PATCH is partial: only changed fields go, so an untouched field keeps its
    // stored value rather than being overwritten with what the form happened to
    // show. certificationNote and sortOrder aren't in the form, so they're never
    // sent and keep whatever is stored.
    const payload: UpdatePaymentMilestonePayload = {};
    if (form.label.trim() !== original.label.trim()) payload.label = form.label.trim();
    if (form.dateLabel.trim() !== original.dateLabel.trim()) payload.dateLabel = form.dateLabel.trim();
    if (form.amountInr.trim() !== original.amountInr.trim()) payload.amountInr = amount;
    // Never for a paid milestone: the control is hidden, and sending either
    // enum value would silently un-settle it.
    if (!paid && form.status !== original.status) payload.status = form.status;

    try {
      await updatePaymentMilestone(projectId, milestoneId, payload);
      setSubmitting(false);
      onSaved?.();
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
      aria-label="Edit payment milestone"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[560px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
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
                <Pencil className="size-[19px]" strokeWidth={1.75} />
              </span>
              <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white!">
                Edit payment milestone
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
              <Field label="Label" required
                inputRef={firstFieldRef} value={form.label} onChange={set("label")}
                placeholder="Eg:- Advanced payment" />

              {/* Free text, not a date — the DTO's example is "On foundation
                  completion", i.e. a condition rather than a calendar day. */}
              <Field label="Date label" required
                value={form.dateLabel} onChange={set("dateLabel")}
                placeholder="Eg:- On completion"
                hint="A date or a condition, e.g. “On foundation completion”." />

              <Field label="Amount (INR)" required type="number"
                value={form.amountInr} onChange={set("amountInr")}
                placeholder="Eg:- ₹10,00,000" />

              {/* A settled milestone can't be moved back to Due or Locked, so
                  the status reads as a fact rather than a choice. */}
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label text="Status" />
                {paid ? (
                  <>
                    <span className="inline-flex h-10 items-center gap-1.5 self-start rounded-xl bg-[#22C55E]/10 px-3.5 text-[12.5px] font-semibold text-[#22C55E] ring-1 ring-inset ring-[#22C55E]/25">
                      <span className="size-1.5 rounded-full bg-[#22C55E]" /> Paid
                    </span>
                    <p className="text-[11.5px] leading-snug text-white/45">
                      Already paid - status can&apos;t be changed.
                    </p>
                  </>
                ) : (
                  <SelectField
                    value={form.status}
                    onChange={(v) => set("status")(v)}
                    options={STATUS_OPTIONS}
                    ariaLabel="Status"
                  />
                )}
              </div>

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
                // Reverts to the loaded row — emptying the form would drop the
                // required values and leave Save stuck disabled.
                onClick={() => setForm(draftFrom(installment))}
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#F04438] transition-colors hover:bg-[#282626] hover:text-[#F04438] disabled:opacity-50 cursor-pointer"
              >
                Reset
              </Button>
              <Button
                type="submit"
                disabled={!isValid || submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[22px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <label className="text-[12.5px] font-medium text-white/85">
      {text} {required && <span className="text-[#F04438]">*</span>}
    </label>
  );
}

function Field({
  label, required, type = "text", value, onChange, placeholder, inputRef, hint,
}: {
  label: string; required?: boolean; type?: string;
  value: string; onChange: (v: string) => void; placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>; hint?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label text={label} required={required} />
      <input
        ref={inputRef}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] placeholder:text-[#5F5A55] outline-none transition-colors focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
      />
      {hint && <p className="text-[11.5px] leading-snug text-white/45">{hint}</p>}
    </div>
  );
}

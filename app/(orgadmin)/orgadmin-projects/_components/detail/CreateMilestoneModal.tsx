"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ClipboardList, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import SelectField from "@/components/ui/select-field";
import { createPaymentMilestone, type NewPaymentMilestonePayload } from "@/lib/projects";

// Numeric fields are kept as strings while typing and coerced on submit.
type MilestoneDraft = {
  label: string;
  dateLabel: string;
  amountInr: string;
  status: "Due" | "Locked";
};

// Status mirrors the DTO's default — a milestone is only payable once
// explicitly set to Due.
const EMPTY: MilestoneDraft = {
  label: "", dateLabel: "", amountInr: "", status: "Locked",
};

// The DTO's enum. "Paid" isn't creatable — that state comes from confirming a
// payment, not from this form.
const STATUS_OPTIONS = [
  { value: "Locked", label: "Locked" },
  { value: "Due", label: "Due now" },
];

const REQUIRED: (keyof MilestoneDraft)[] = ["label", "dateLabel", "amountInr"];

export default function CreateMilestoneModal({
  open, projectId, onClose, onCreated,
}: {
  open: boolean;
  projectId: string;
  onClose: () => void;
  // Refetches the schedule so the new installment appears in the table.
  onCreated?: () => void;
}) {
  const [form, setForm] = useState<MilestoneDraft>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  // Rendered into document.body, escaping .dashboard-portal — its persisted
  // animation transform would otherwise make `fixed` resolve to it rather than
  // the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY });
    setSubmitting(false);
    setError(null);
    const t = setTimeout(() => firstFieldRef.current?.focus(), 50);
    return () => clearTimeout(t);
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

  const set = (k: keyof MilestoneDraft) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  // amountInr has a minimum of 1, so a typed 0 is not submittable.
  const amount = Number(form.amountInr);
  const amountOk = Number.isFinite(amount) && amount >= 1;
  const isValid = REQUIRED.every((k) => form[k].trim() !== "") && amountOk;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting) return;
    setSubmitting(true);
    setError(null);

    // certificationNote and sortOrder are left out entirely — the DTO defaults
    // sortOrder to the next free position.
    const payload: NewPaymentMilestonePayload = {
      label: form.label.trim(),
      dateLabel: form.dateLabel.trim(),
      amountInr: amount,
      status: form.status,
    };

    try {
      await createPaymentMilestone(projectId, payload);
      setSubmitting(false);
      onCreated?.();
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
      aria-label="Create payment milestone"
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
                <ClipboardList className="size-[21px]" strokeWidth={1.75} />
              </span>
              <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white!">
                Create payment milestone
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
              <Field label="Label" required
                inputRef={firstFieldRef} value={form.label} onChange={set("label")}
                placeholder="Eg:- Advanced payment" />

              {/* Free text, not a date — the DTO's example is "On foundation
                  completion", i.e. a condition rather than a calendar day.
                  Placeholder kept short so it isn't clipped at half width. */}
              <Field label="Date label" required
                value={form.dateLabel} onChange={set("dateLabel")}
                placeholder="Eg:- On completion"
                hint="A date or a condition, e.g. “On foundation completion”." />

              <Field label="Amount (INR)" required type="number"
                value={form.amountInr} onChange={set("amountInr")}
                placeholder="Eg:- ₹10,00,000" />

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label text="Status" />
                <SelectField
                  value={form.status}
                  onChange={(v) => set("status")(v)}
                  options={STATUS_OPTIONS}
                  ariaLabel="Status"
                />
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
                onClick={() => setForm({ ...EMPTY })}
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#F04438] transition-colors hover:bg-[#282626] hover:text-[#F04438] disabled:opacity-50 cursor-pointer"
              >
                Clear
              </Button>
              <Button
                type="submit"
                disabled={!isValid || submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[22px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Add Milestone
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

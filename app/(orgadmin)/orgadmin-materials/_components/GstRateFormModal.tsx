"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Percent, X } from "lucide-react";
import DateField from "@/components/ui/date-field";
import ProjectFormIllustration from "@/app/(orgadmin)/orgadmin-projects/_components/ProjectFormIllustration";
import { toIsoDate, type GstRatePayload } from "./gst-data";

const EMPTY = { hsnSacCode: "", ratePercent: "", effectiveFrom: "", effectiveTo: "" };

type FormState = typeof EMPTY;

export default function GstRateFormModal({
  open, onClose, onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: GstRatePayload) => Promise<void> | void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Reset each time it opens.
  useEffect(() => {
    if (!open) return;
    setForm(EMPTY);
    setError(null);
    setSubmitting(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open || !mounted) return null;

  const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    // GST codes are 4, 6 or 8 digits (SAC is always 6).
    const code = form.hsnSacCode.trim();
    if (!/^(\d{4}|\d{6}|\d{8})$/.test(code)) {
      return setError("HSN / SAC has to be 4, 6 or 8 digits.");
    }

    const rate = Number(form.ratePercent);
    if (form.ratePercent.trim() === "" || !Number.isFinite(rate)) {
      return setError("Enter the GST rate.");
    }
    // A percentage, not a multiplier — 18 means 18%, so anything above 100 is
    // a typo rather than a valid rate.
    if (rate < 0 || rate > 100) {
      return setError("Rate has to be between 0 and 100.");
    }

    // Dormant while the date fields are disabled — both stay blank, so nothing
    // below fires. Kept so re-enabling the inputs restores the whole path.
    // A closed period has to run forwards; same-day would be a zero-length
    // window, so the end has to be strictly later.
    const { effectiveFrom, effectiveTo } = form;
    if (effectiveFrom && effectiveTo && effectiveTo <= effectiveFrom) {
      return setError("Effective to has to be after effective from.");
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        hsnSacCode: code,
        ratePercent: rate,
        // Omitted when blank so the backend applies its own defaults: today for
        // the start, open-ended for the end.
        ...(effectiveFrom ? { effectiveFrom: toIsoDate(effectiveFrom) } : {}),
        ...(effectiveTo ? { effectiveTo: toIsoDate(effectiveTo) } : {}),
      });
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't record this rate. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Record GST rate"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[700px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] animate-[fadeIn_0.15s_ease-out] sm:h-auto sm:rounded-3xl">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="no-scrollbar grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-5 py-6 lg:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Percent className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    New GST rate
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Code, rate, dates</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-5">
                <ProjectFormIllustration className="w-full max-w-[158px]" />
                <h3 className="mt-5 text-center font-[Canela,serif] text-[15px] font-bold leading-tight text-[#C9A24D]">
                  Rates Keep Their History
                </h3>
                <p className="mt-1.5 text-center text-[11px] leading-relaxed text-white/70">
                  Old rates are never overwritten, so past invoices keep their tax.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Percent className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    New GST rate
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Code, rate, dates</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="HSN / SAC code" required />
                  <Input
                    value={form.hsnSacCode}
                    // Digits only — the length check on submit does the rest.
                    onChange={(v) => set("hsnSacCode")(v.replace(/\D/g, "").slice(0, 8))}
                    placeholder="2523"
                    inputMode="numeric"
                    autoFocus
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Rate (%)" required />
                  <Input
                    value={form.ratePercent}
                    onChange={(v) => set("ratePercent")(v.replace(/[^\d.]/g, "").slice(0, 6))}
                    placeholder="18"
                    inputMode="decimal"
                  />
                </div>

                {/* Disabled until the backend accepts the dates on create — the
                    fields would otherwise look editable but never persist. */}
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Effective from" />
                  <DateField
                    value={form.effectiveFrom}
                    onChange={set("effectiveFrom")}
                    placeholder="Starts today"
                    ariaLabel="Effective from"
                    disabled
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Effective to" />
                  <DateField
                    value={form.effectiveTo}
                    onChange={set("effectiveTo")}
                    // Can't close before it opens.
                    min={form.effectiveFrom || undefined}
                    placeholder="No end date"
                    ariaLabel="Effective to"
                    disabled
                  />
                </div>

                <p className="text-center text-[11.5px] font-medium leading-snug text-[#F04438] sm:col-span-2">
                  Functionality coming soon
                </p>
              </div>
            </div>
          </div>

          {/* Pinned outside the scroll area so the actions are never cropped. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-4 pb-5 pt-1 sm:px-5">
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F04438]">
                {error}
              </p>
            )}
            {/* Both disabled while rate creation is pending backend support —
                the form is view-only until then. */}
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => { setForm(EMPTY); setError(null); }}
                disabled
                className="h-10 cursor-not-allowed whitespace-nowrap rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] opacity-50 transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled
                className="inline-flex h-10 cursor-not-allowed items-center gap-2 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white opacity-60 shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Record Rate
              </button>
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

function Input({
  value, onChange, ...rest
}: {
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <input
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] hover:border-white/[0.14] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
    />
  );
}

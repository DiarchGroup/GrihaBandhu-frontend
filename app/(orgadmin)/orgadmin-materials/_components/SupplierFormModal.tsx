"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Truck, X } from "lucide-react";
import ProjectFormIllustration from "@/app/(orgadmin)/orgadmin-projects/_components/ProjectFormIllustration";
import { type SupplierPayload, type SupplierRow } from "./suppliers-data";

const EMPTY = { name: "", contactInfo: "" };

type FormState = typeof EMPTY;

function toForm(s: SupplierRow): FormState {
  return {
    name: s.name,
    contactInfo: s.contactInfo ?? "",
  };
}

export default function SupplierFormModal({
  open, supplier, onClose, onSubmit,
}: {
  open: boolean;
  /** null creates, a row edits it. */
  supplier: SupplierRow | null;
  onClose: () => void;
  onSubmit: (payload: SupplierPayload) => Promise<void> | void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const editing = supplier !== null;

  // Reset each time it opens, seeded from the row when editing.
  useEffect(() => {
    if (!open) return;
    setForm(supplier ? toForm(supplier) : EMPTY);
    setError(null);
    setSubmitting(false);
  }, [open, supplier]);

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
    if (!form.name.trim()) return setError("Give the supplier a name.");

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        // Sent even when blank: on edit that's how existing details get cleared.
        contactInfo: form.contactInfo.trim(),
      });
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't save this supplier. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit supplier" : "Add supplier"}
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
                  <Truck className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    {editing ? "Edit supplier" : "New supplier"}
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Name and contact</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-5">
                <ProjectFormIllustration className="w-full max-w-[158px]" />
                <h3 className="mt-6 text-center font-[Canela,serif] text-[17px] font-bold leading-tight text-[#C9A24D]">
                  Your Supply Network
                </h3>
                <p className="mt-2 text-center text-[12px] leading-relaxed text-white/75">
                  Suppliers here are shared across your organisation's projects.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Truck className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    {editing ? "Edit supplier" : "Add supplier"}
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Name and contact</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label text="Name" required />
                  <Input
                    value={form.name}
                    onChange={set("name")}
                    placeholder="Sharma Building Materials"
                    maxLength={160}
                    autoFocus
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label text="Contact info" />
                  <textarea
                    value={form.contactInfo}
                    onChange={(e) => set("contactInfo")(e.target.value)}
                    placeholder={"+91 98765 43210\nsales@sharmabuild.in\n12 MG Road, Indiranagar, Bengaluru 560038"}
                    rows={5}
                    maxLength={500}
                    className="no-scrollbar w-full resize-none rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] hover:border-white/[0.14] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
                  />
                  <p className="text-[11.5px] leading-snug text-white/45">
                    Phone, email, address — one free-text field, formatted however you like.
                  </p>
                </div>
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
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setForm(supplier ? toForm(supplier) : EMPTY);
                  setError(null);
                }}
                disabled={submitting}
                className="h-10 whitespace-nowrap rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] transition-colors hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {editing ? "Save Changes" : "Add Supplier"}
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

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Pencil, Loader2, CalendarDays } from "lucide-react";

import { Button } from "@/components/ui/button";
import SelectField from "@/components/ui/select-field";

import {
  updateConstructionMilestone,
  type ConstructionMilestone,
} from "@/lib/projects";

type MilestoneDraft = {
  title: string;
  date_label: string;
  status: "Not Started" | "In Progress" | "Completed";
  sort_order: string;
};

const STATUS_OPTIONS = [
  { value: "Not Started", label: "Not Started" },
  { value: "In Progress", label: "In Progress" },
  { value: "Completed", label: "Completed" },
];

function toDateInputValue(value: string | null | undefined): string {
  if (!value || value === "—") return "";

  // Already in the format expected by input[type="date"].
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  // Convert labels such as "01 Oct 2026" to YYYY-MM-DD.
  const match = value.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);

  if (match) {
    const [, day, monthText, year] = match;
    const months: Record<string, string> = {
      jan: "01",
      feb: "02",
      mar: "03",
      apr: "04",
      may: "05",
      jun: "06",
      jul: "07",
      aug: "08",
      sep: "09",
      oct: "10",
      nov: "11",
      dec: "12",
    };

    const month = months[monthText.slice(0, 3).toLowerCase()];

    if (month) {
      return `${year}-${month}-${day.padStart(2, "0")}`;
    }
  }

  // Unknown formats cannot safely be used as date input values.
  return "";
}

function draftFrom(
  milestone: ConstructionMilestone,
): MilestoneDraft {
  const status = STATUS_OPTIONS.some(
    (option) => option.value === milestone.status,
  )
    ? (milestone.status as MilestoneDraft["status"])
    : "Not Started";

  return {
    title: milestone.title ?? "",
    date_label: toDateInputValue(milestone.date_label),
    status,
    sort_order: String(milestone.sort_order ?? 1),
  };
}

export default function EditConstructionMilestoneModal({
  open,
  projectId,
  milestone,
  onClose,
  onSaved,
}: {
  open: boolean;
  projectId: string;
  milestone: ConstructionMilestone | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [form, setForm] = useState<MilestoneDraft | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || !milestone) {
      setForm(null);
      return;
    }

    setForm(draftFrom(milestone));
    setSubmitting(false);
    setError(null);

    const timer = window.setTimeout(() => {
      firstFieldRef.current?.focus();
    }, 50);

    return () => window.clearTimeout(timer);
  }, [open, milestone]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, submitting, onClose]);

  const setField =
    (field: keyof MilestoneDraft) => (value: string) => {
      setForm((current) =>
        current ? { ...current, [field]: value } : current,
      );
    };

  if (!open || !mounted || !milestone || !form) {
    return null;
  }

  const original = draftFrom(milestone);
  const order = Number(form.sort_order);

  const valid =
    form.title.trim() !== "" &&
    form.date_label.trim() !== "" &&
    Number.isInteger(order) &&
    order >= 1;

  const dirty =
    form.title.trim() !== original.title.trim() ||
    form.date_label !== original.date_label ||
    form.status !== original.status ||
    form.sort_order.trim() !== original.sort_order.trim();

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const currentForm = form;
    const currentMilestone = milestone;

    if (
      !currentForm ||
      !currentMilestone ||
      !valid ||
      !dirty ||
      submitting
    ) {
      return;
    }

    setSubmitting(true);
    setError(null);

    const originalDraft = draftFrom(currentMilestone);
    const currentOrder = Number(currentForm.sort_order);

    const payload = {
      ...(currentForm.title.trim() !== originalDraft.title.trim()
        ? { title: currentForm.title.trim() }
        : {}),
      ...(currentForm.date_label !== originalDraft.date_label
        ? { date_label: currentForm.date_label }
        : {}),
      ...(currentForm.status !== originalDraft.status
        ? { status: currentForm.status }
        : {}),
      ...(currentForm.sort_order.trim() !==
      originalDraft.sort_order.trim()
        ? { sort_order: currentOrder }
        : {}),
    };

    try {
      await updateConstructionMilestone(
        projectId,
        currentMilestone.id,
        payload,
      );

      onSaved?.();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update construction milestone.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !submitting
        ) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Edit construction milestone"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[560px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] sm:h-auto sm:max-h-[90vh] sm:rounded-3xl">
        {/* Golden top-edge glow */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent"
        />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] disabled:opacity-40"
        >
          <X className="size-[18px]" />
        </button>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {/* Header */}
            <div className="mb-6 flex items-center gap-3 pr-12">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                <Pencil className="size-5" />
              </span>

              <div>
                <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white">
                  Edit Construction Milestone
                </h2>

                <p className="mt-1 text-xs text-white/45">
                  Update the construction schedule.
                </p>
              </div>
            </div>

            {/* Form fields */}
            <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
              <Field
                label="Milestone title"
                required
                inputRef={firstFieldRef}
                value={form.title}
                onChange={setField("title")}
                placeholder="e.g. Foundation Work"
              />

              {/* Calendar date picker */}
              <Field
                label="Due date"
                required
                type="date"
                value={form.date_label}
                onChange={setField("date_label")}
                hint="Select the due date from the calendar."
              />

              {/* Status */}
              <div className="flex min-w-0 flex-col gap-1.5">
                <label className="text-[12.5px] font-medium text-white/85">
                  Status <span className="text-[#F04438]">*</span>
                </label>

                <SelectField
                  value={form.status}
                  onChange={(value) => setField("status")(value)}
                  options={STATUS_OPTIONS}
                  ariaLabel="Construction milestone status"
                />
              </div>

              {/* Sort order */}
              <Field
                label="Sort order"
                required
                type="number"
                value={form.sort_order}
                onChange={setField("sort_order")}
                placeholder="e.g. 1"
                hint="Enter a positive whole number."
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 text-sm text-[#F87171]"
              >
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-white/[0.07] p-5 sm:px-6">
            <Button
              type="button"
              variant="ghost"
              disabled={submitting}
              onClick={() => {
                if (!milestone) return;

                setForm(draftFrom(milestone));
                setError(null);
              }}
              className="h-[46px] rounded-[18px] border border-white/10 bg-[#1E1D1D] px-5 text-sm font-semibold text-white/75 hover:bg-white/[0.06] hover:text-white"
            >
              Reset
            </Button>

            <Button
              type="submit"
              disabled={!valid || !dirty || submitting}
              className="h-[46px] gap-2 rounded-[18px] border border-white/16 bg-gradient-to-b from-[#D1AF70] via-[#C18827] to-[#C09C5E] px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              {submitting && (
                <Loader2 className="size-4 animate-spin" />
              )}
              Save changes
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Field({
  label,
  required,
  type = "text",
  value,
  onChange,
  placeholder,
  inputRef,
  hint,
}: {
  label: string;
  required?: boolean;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  hint?: string;
}) {
  const isDate = type === "date";

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className="text-[12.5px] font-medium text-white/85">
        {label}{" "}
        {required && <span className="text-[#F04438]">*</span>}
      </label>

      <div className="relative">
        <input
          ref={inputRef}
          type={type}
          min={type === "number" ? 1 : undefined}
          step={type === "number" ? 1 : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          className={`h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/[0.12] ${
            isDate ? "pr-10 [color-scheme:dark]" : ""
          }`}
        />

        {isDate && (
          <CalendarDays
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#C9A24D]"
          />
        )}
      </div>

      {hint && (
        <p className="text-[11.5px] leading-snug text-white/45">
          {hint}
        </p>
      )}
    </div>
  );
}
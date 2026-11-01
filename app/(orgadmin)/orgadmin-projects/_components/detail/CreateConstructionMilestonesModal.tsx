"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ClipboardList, Loader2, CalendarDays } from "lucide-react";

import { Button } from "@/components/ui/button";
import SelectField from "@/components/ui/select-field";
import { createConstructionMilestone } from "@/lib/projects";

type MilestoneDraft = {
  title: string;
  date_label: string;
  status: string;
  sort_order: string;
};

const EMPTY: MilestoneDraft = {
  title: "",
  date_label: "",
  status: "Not Started",
  sort_order: "1",
};

const STATUS_OPTIONS = [
  { value: "Not Started", label: "Not Started" },
  { value: "In Progress", label: "In Progress" },
  { value: "Completed", label: "Completed" },
];

export default function CreateConstructionMilestoneModal({
  open,
  projectId,
  onClose,
  onCreated,
}: {
  open: boolean;
  projectId: string;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const [form, setForm] = useState<MilestoneDraft>({ ...EMPTY });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    setForm({ ...EMPTY });
    setError(null);
    setSubmitting(false);

    const timer = window.setTimeout(() => {
      firstFieldRef.current?.focus();
    }, 50);

    return () => window.clearTimeout(timer);
  }, [open]);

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
  }, [open, onClose, submitting]);

  if (!open || !mounted) {
    return null;
  }

  const set =
    (key: keyof MilestoneDraft) => (value: string) => {
      setForm((current) => ({
        ...current,
        [key]: value,
      }));
    };

  const order = Number(form.sort_order);

  const isValid =
    form.title.trim().length > 0 &&
    form.date_label.trim().length > 0 &&
    form.status.trim().length > 0 &&
    form.sort_order.trim() !== "" &&
    Number.isInteger(order) &&
    order >= 0;

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!isValid || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      await createConstructionMilestone(projectId, {
        title: form.title.trim(),
        date_label: form.date_label,
        status: form.status,
        sort_order: order,
      });

      onCreated?.();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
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
      aria-label="Create construction milestone"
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
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] disabled:opacity-50"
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
                <ClipboardList
                  className="size-[21px]"
                  strokeWidth={1.75}
                />
              </span>

              <div>
                <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white">
                  Create Construction Milestones
                </h2>

                <p className="mt-1 text-xs text-white/45">
                  Add a construction stage to this project
                </p>
              </div>
            </div>

            {/* Form fields */}
            <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
              <Field
                label="Title"
                required
                inputRef={firstFieldRef}
                value={form.title}
                onChange={set("title")}
                placeholder="e.g. Foundation Work"
              />

              {/* Calendar date picker */}
              <Field
                label="Due date"
                required
                type="date"
                value={form.date_label}
                onChange={set("date_label")}
                hint="Select the milestone due date from the calendar."
              />

              {/* Status */}
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label text="Status" required />

                <SelectField
                  value={form.status}
                  onChange={set("status")}
                  options={STATUS_OPTIONS}
                  ariaLabel="Construction milestone status"
                />
              </div>

              {/* Sort order */}
              <Field
                label="Sort Order"
                required
                type="number"
                value={form.sort_order}
                onChange={set("sort_order")}
                placeholder="e.g. 1"
                hint="Enter 0 or a positive whole number."
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-white/[0.07] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            {error && (
              <p
                role="alert"
                className="min-w-0 flex-1 text-xs leading-snug text-[#F87171]"
              >
                {error}
              </p>
            )}

            <div className="flex shrink-0 items-center justify-end gap-3 sm:ml-auto">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setForm({ ...EMPTY });
                  setError(null);
                }}
                disabled={submitting}
                className="h-[46px] rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-5 text-sm font-semibold text-[#F04438] hover:bg-[#282626] hover:text-[#F04438]"
              >
                Clear
              </Button>

              <Button
                type="submit"
                disabled={!isValid || submitting}
                className="h-[46px] gap-2 rounded-[18px] border border-white/16 bg-gradient-to-b from-[#D1AF70] via-[#C18827] to-[#C09C5E] px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-45"
              >
                {submitting && (
                  <Loader2 className="size-4 animate-spin" />
                )}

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

function Label({
  text,
  required,
}: {
  text: string;
  required?: boolean;
}) {
  return (
    <label className="text-[12.5px] font-medium text-white/85">
      {text}{" "}
      {required && (
        <span className="text-[#F04438]">*</span>
      )}
    </label>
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
      <Label text={label} required={required} />

      <div className="relative">
        <input
          ref={inputRef}
          type={type}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? 1 : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          className={`h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/[0.12] ${
            isDate
              ? "pr-10 [color-scheme:dark]"
              : ""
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

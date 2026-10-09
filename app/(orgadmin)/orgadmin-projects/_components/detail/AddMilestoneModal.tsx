"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Milestone as MilestoneIcon, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import SelectField from "@/components/ui/select-field";
import ProjectFormIllustration from "../ProjectFormIllustration";

export type MilestoneFormData = {
  projectId: string;
  title: string;
  description: string;
  status: string;
  progress: number;
  sortOrder: number;
};

export type MilestoneItem = MilestoneFormData & {
  id: string;
  createdAt?: string;
  dateLabel?: string;
};

const STATUS_OPTIONS = [
  { value: "Pending", label: "Pending" },
  { value: "In Progress", label: "In Progress" },
  { value: "Completed", label: "Completed" },
  { value: "On Hold", label: "On Hold" },
];

export default function AddMilestoneModal({
  open,
  projectId,
  nextSortOrder = 1,
  onClose,
  onCreated,
}: {
  open: boolean;
  projectId: string;
  nextSortOrder?: number;
  onClose: () => void;
  onCreated?: (milestone: MilestoneItem) => void;
}) {
  const [form, setForm] = useState<MilestoneFormData>({
    projectId: projectId || "",
    title: "",
    description: "",
    status: "In Progress",
    progress: 0,
    sortOrder: nextSortOrder,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setForm({
      projectId: projectId || "",
      title: "",
      description: "",
      status: "In Progress",
      progress: 0,
      sortOrder: nextSortOrder,
    });
    setSubmitting(false);
    setError(null);
    const t = setTimeout(() => titleInputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open, projectId, nextSortOrder]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  if (!open || !mounted) return null;

  const update = <K extends keyof MilestoneFormData>(key: K, value: MilestoneFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setForm({
      projectId: projectId || "",
      title: "",
      description: "",
      status: "In Progress",
      progress: 0,
      sortOrder: nextSortOrder,
    });
    setError(null);
  };

  const isValid = form.title.trim().length > 0 && form.projectId.trim().length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting) return;

    setSubmitting(true);
    setError(null);

    const payload: MilestoneFormData = {
      projectId: form.projectId.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      progress: Math.min(100, Math.max(0, Number(form.progress) || 0)),
      sortOrder: Math.max(1, Number(form.sortOrder) || 1),
    };

    const newMilestone: MilestoneItem = {
      id: `ms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ...payload,
      createdAt: new Date().toISOString(),
      dateLabel: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    };

    try {
      // 1. Try sending to the project milestones endpoint
      const response = await fetch(`/api/v1/projects/${encodeURIComponent(payload.projectId)}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => null);

      // 2. If project-specific route failed, try fallback /api/milestones
      if (!response || !response.ok) {
        await fetch("/api/milestones", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }).catch(() => null);
      }

      // 3. Save to localStorage to guarantee instant persistence & offline visibility
      if (typeof window !== "undefined") {
        try {
          const key = `gb_milestones_${payload.projectId}`;
          const existingRaw = localStorage.getItem(key);
          const existingList: MilestoneItem[] = existingRaw ? JSON.parse(existingRaw) : [];
          const updated = [...existingList, newMilestone];
          localStorage.setItem(key, JSON.stringify(updated));
        } catch {}
      }

      onCreated?.(newMilestone);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to create milestone. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Add Milestone"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[1010px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:max-h-[min(680px,calc(100vh-2rem))] sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
        {/* Warm top-edge glow, matching the reference's lit bezel */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] hover:bg-white/[0.06] hover:text-[#EDE7DE] transition-colors cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Two-column layout: Left decorative aside, right scrollable form */}
          <div className="grid min-h-0 flex-1 gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
            {/* Header + illustration in the left panel */}
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-6 py-7 lg:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-white ring-1 ring-white/10">
                  <MilestoneIcon className="size-[21px] text-[#C9A24D]" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    Add Milestone
                  </h2>
                  <p className="mt-0.5 text-[12px] text-white/70!">
                    Update the fields below
                  </p>
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-4">
                <ProjectFormIllustration className="w-full max-w-[170px]" />
                <h3 className="mt-6 text-center font-[Canela,serif] text-[19px] font-bold leading-tight text-[#C9A24D]">
                  Update the details
                </h3>
                <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-white/75">
                  Adjust the milestone details — changes apply as soon as you save.
                </p>
              </div>
            </aside>

            {/* Right form column */}
            <div className="no-scrollbar flex min-w-0 min-h-0 flex-col overflow-y-auto">
              {/* Mobile header (hidden on lg) */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-white ring-1 ring-white/10">
                  <MilestoneIcon className="size-[21px] text-[#C9A24D]" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    Add Milestone
                  </h2>
                  <p className="mt-0.5 text-[12px] text-white/70!">
                    Update the fields below
                  </p>
                </div>
              </div>

              {error && (
                <div className="mb-4 rounded-xl border border-[#F87171]/40 bg-[#F87171]/10 px-4 py-2.5 text-[12.5px] text-[#FCA5A5]">
                  {error}
                </div>
              )}

              {/* Form Fields Grid */}
              <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
                {/* Project ID */}
                <Field
                  label="Project ID"
                  required
                  value={form.projectId}
                  onChange={(v) => update("projectId", v)}
                  placeholder="e.g. GRB-2026-0412"
                  hint="Identifier of the project for this milestone."
                />

                {/* Milestone Title */}
                <Field
                  label="Milestone title"
                  required
                  inputRef={titleInputRef}
                  value={form.title}
                  onChange={(v) => update("title", v)}
                  placeholder="e.g. Foundation & Plinth Beam Casting"
                />

                {/* Status */}
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Status" required />
                  <SelectField
                    value={form.status}
                    options={STATUS_OPTIONS}
                    onChange={(val) => update("status", val)}
                    ariaLabel="Status"
                  />
                  <p className="text-[11.5px] leading-snug text-white/45">
                    Set manually — it won't follow progress or dates.
                  </p>
                </div>

                {/* Progress percent */}
                <Field
                  label="Progress percent"
                  type="number"
                  suffix="%"
                  value={String(form.progress)}
                  onChange={(v) => {
                    const num = Math.min(100, Math.max(0, Number(v) || 0));
                    update("progress", num);
                  }}
                  placeholder="0"
                />

                {/* Sort order */}
                <Field
                  label="Sort order"
                  type="number"
                  value={String(form.sortOrder)}
                  onChange={(v) => update("sortOrder", Math.max(1, Number(v) || 1))}
                  placeholder="1"
                  hint="Sequence position in the milestone timeline."
                />

                {/* Description (spans 2 columns) */}
                <div className="sm:col-span-2 flex min-w-0 flex-col gap-1.5">
                  <Label text="Description" />
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    placeholder="Describe work scope, stage deliverables, or engineering inspection notes..."
                    className="w-full rounded-xl border border-white/[0.07] bg-[#131211] p-3.5 text-[13px] text-[#F3EEE6] placeholder:text-[#5F5A55] outline-none transition-colors focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12 resize-none"
                  />
                  <p className="text-[11.5px] leading-snug text-white/45">
                    Optional notes or inspection criteria for on-site execution.
                  </p>
                </div>
              </div>

              {/* Bottom Actions matching Image 2 */}
              <div className="mt-8 flex items-center justify-end gap-3 pb-2 pt-2 border-t border-white/[0.06]">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={submitting}
                  className="h-[46px] rounded-[18px] border border-white/[0.09] bg-[#191817] px-6 text-[14px] font-semibold text-[#D4CDC3] hover:bg-white/[0.08] hover:text-[#F3EEE6] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Reset
                </button>

                <Button
                  type="submit"
                  disabled={!isValid || submitting}
                  className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[24px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-[0_4px_16px_rgba(200,149,60,0.30)]"
                >
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Save changes
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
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
  label,
  required,
  suffix,
  type = "text",
  value,
  onChange,
  placeholder,
  inputRef,
  hint,
  error,
  disabled,
}: {
  label: string;
  required?: boolean;
  suffix?: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  hint?: string;
  error?: string | null;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label text={label} required={required} />
      <div className="relative">
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          className={`h-10 w-full rounded-xl border pl-3.5 ${
            suffix ? "pr-14" : "pr-3.5"
          } text-[13px] placeholder:text-[#5F5A55] outline-none transition-colors ${
            disabled
              ? "cursor-not-allowed border-white/[0.05] bg-[#0F0E0D] text-[#8A8178]"
              : error
              ? "border-[#F87171]/70 bg-[#131211] text-[#F3EEE6] focus:border-[#F87171] focus:ring-2 focus:ring-[#F87171]/15"
              : "border-white/[0.07] bg-[#131211] text-[#F3EEE6] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
          }`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#6F6862]">
            {suffix}
          </span>
        )}
      </div>
      {error ? (
        <p className="text-[11.5px] font-medium leading-snug text-[#F87171]">{error}</p>
      ) : (
        hint && <p className="text-[11.5px] leading-snug text-white/45">{hint}</p>
      )}
    </div>
  );
}

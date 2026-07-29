"use client";

import { useEffect, useRef, useState } from "react";
import {
  X, User, Building2, MapPin, IndianRupee, Clock, Calendar, Hourglass,
  Bell, Save, Loader2, Mail, UserCog,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createProject, fetchMyOrganization, updateProject, type NewProjectPayload, type Organization, type Project, type UpdateProjectPayload } from "@/lib/projects";

// Numeric fields are kept as strings while typing and coerced on submit.
export type NewProjectDraft = {
  customerName: string;
  clientEmail: string;
  projectManagerUserId: string;
  projectName: string;
  location: string;
  totalBudgetInr: string;
  progressPercent: string;
  daysOnSite: string;
  daysRemaining: string;
  amountPaidInr: string;
  alertText: string;
};

const EMPTY: NewProjectDraft = {
  customerName: "", clientEmail: "", projectManagerUserId: "",
  projectName: "", location: "",
  totalBudgetInr: "", progressPercent: "", daysOnSite: "", daysRemaining: "",
  amountPaidInr: "", alertText: "",
};

function draftFromProject(p: Project): NewProjectDraft {
  const s = (v: unknown) => (v === undefined || v === null ? "" : String(v));
  return {
    customerName: s(p.customerName),
    clientEmail: s(p.clientEmail),
    projectManagerUserId: s(p.projectManagerUserId),
    projectName: s(p.name),
    location: s(p.location),
    totalBudgetInr: s(p.totalBudgetInr),
    progressPercent: s(p.progressPercent),
    daysOnSite: s(p.daysOnSite),
    daysRemaining: s(p.daysRemaining),
    amountPaidInr: s(p.amountPaidInr),
    alertText: "",
  };
}

// Required per CreateProjectDto (the *-marked fields). organizationId is NOT part
// of the create form — the org is the caller's own (GET /organizations/me). The
// numeric extras below are optional and omitted when blank.
const REQUIRED: (keyof NewProjectDraft)[] = [
  "customerName", "clientEmail", "projectManagerUserId", "projectName", "location",
  "totalBudgetInr",
];

export default function AddProjectModal({
  open, onClose, editProject, onSaved,
}: {
  open: boolean;
  onClose: () => void;
  // When provided, the modal opens in edit mode: prefilled and PATCHing on save.
  editProject?: Project | null;
  onSaved?: () => void;
}) {
  const isEdit = !!editProject;
  const [form, setForm] = useState<NewProjectDraft>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // The caller's own org (GET /organizations/me), used for edit-mode PATCH.
  const [myOrg, setMyOrg] = useState<Organization | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setForm(editProject ? draftFromProject(editProject) : { ...EMPTY });
      setSubmitting(false);
      setError(null);
      setConfirmOpen(false);
      const t = setTimeout(() => firstFieldRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [open, editProject]);

  // Resolve the caller's org from /organizations/me once the modal opens.
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetchMyOrganization().then((org) => { if (active) setMyOrg(org); });
    return () => { active = false; };
  }, [open]);

  // When the confirmation step is open, Escape dismisses that first, not the whole modal.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmOpen) { if (!submitting) setConfirmOpen(false); return; }
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, confirmOpen, submitting]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;

  const set = (k: keyof NewProjectDraft) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.clientEmail.trim());
  const isValid = REQUIRED.every((k) => form[k].trim() !== "") && emailOk;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting) return;
    setError(null);
    setConfirmOpen(true);
  }

  async function doSave() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    // Only attach an optional numeric field when the user actually entered a value.
    const addOptional = (target: Record<string, unknown>) => {
      const opt = (k: "progressPercent" | "daysOnSite" | "daysRemaining" | "amountPaidInr") => {
        const raw = form[k].trim();
        if (raw !== "") target[k] = Number(raw);
      };
      opt("progressPercent");
      opt("daysOnSite");
      opt("daysRemaining");
      opt("amountPaidInr");
      if (form.alertText.trim()) target.alertText = form.alertText.trim();
    };

    if (isEdit && editProject) {
      const payload: UpdateProjectPayload = {
        customerName: form.customerName.trim(),
        clientEmail: form.clientEmail.trim(),
        projectManagerUserId: form.projectManagerUserId.trim(),
        projectName: form.projectName.trim(),
        location: form.location.trim(),
        totalBudgetInr: Number(form.totalBudgetInr),
      };
      // Preserve the project's org on PATCH; fall back to the caller's own org.
      const orgId = editProject.organizationId || myOrg?.id;
      if (orgId) payload.organizationId = orgId;
      addOptional(payload);

      try {
        await updateProject(editProject.id, payload);
        setSubmitting(false);
        setConfirmOpen(false);
        onSaved?.();
        onClose();
      } catch (err) {
        setSubmitting(false);
        setConfirmOpen(false);
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
      return;
    }

    // organizationId is NOT part of CreateProjectDto (the backend whitelist rejects it);
    // the org is derived server-side, so only collect it in the form for UX.
    const payload: NewProjectPayload = {
      customerName: form.customerName.trim(),
      clientEmail: form.clientEmail.trim(),
      projectManagerUserId: form.projectManagerUserId.trim(),
      projectName: form.projectName.trim(),
      location: form.location.trim(),
      totalBudgetInr: Number(form.totalBudgetInr),
    };
    addOptional(payload);

    try {
      await createProject(payload);
      setSubmitting(false);
      setConfirmOpen(false);
      onSaved?.();
      onClose();
    } catch (err) {
      setSubmitting(false);
      setConfirmOpen(false);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4 sm:p-6"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? "Edit project" : "Add project"}
    >
      <div className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[1040px] flex-col overflow-hidden rounded-sm bg-white shadow-[0_24px_70px_-15px_rgba(17,17,17,0.4)] ring-1 ring-black/5 animate-[fadeIn_0.15s_ease-out]">
        <div className="flex shrink-0 items-start justify-between gap-4 px-7 py-5 border-b border-[#EEF0F3] bg-gradient-to-b from-[#F7F9FC] to-white">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 place-items-center rounded-sm bg-[#2E6BD6] text-white shadow-[0_4px_12px_-2px_rgba(46,107,214,0.5)] shrink-0">
              <Building2 className="size-5" strokeWidth={2} />
            </span>
            <div>
              <h2 className="text-[17px] font-bold text-[#111111] leading-tight">
                {isEdit ? "Edit Project" : "Project Information"}
              </h2>
              <p className="text-[13px] text-[#6B7280] mt-0.5">
                {isEdit ? "Update the details for this project." : "Provide all the details for the project."}
              </p>
            </div>
          </div>
          <button
            type="button" onClick={onClose} aria-label="Close"
            className="grid size-9 place-items-center rounded-sm text-[#9CA3AF] hover:bg-[#EEF0F3] hover:text-[#374151] transition-colors cursor-pointer shrink-0"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 overflow-y-auto px-7 py-7">
            <Field label="Customer Name" required
              icon={<User className="size-4 text-[#9CA3AF]" />}
              inputRef={firstFieldRef} value={form.customerName} onChange={set("customerName")}
              placeholder="e.g. Vikki Malhotra" />

            <Field label="Client Email" required type="email"
              icon={<Mail className="size-4 text-[#9CA3AF]" />}
              value={form.clientEmail} onChange={set("clientEmail")}
              placeholder="e.g. vikki@example.com" />

            <Field label="Project Manager User ID" required
              icon={<UserCog className="size-4 text-[#9CA3AF]" />}
              value={form.projectManagerUserId} onChange={set("projectManagerUserId")}
              placeholder="e.g. user_01K…" />

            <Field label="Project Name" required
              icon={<Building2 className="size-4 text-[#9CA3AF]" />}
              value={form.projectName} onChange={set("projectName")}
              placeholder="e.g. Villa Ranchi - Phase 2" />

            <Field label="Location" required
              icon={<MapPin className="size-4 text-[#9CA3AF]" />}
              value={form.location} onChange={set("location")}
              placeholder="e.g. Pune, Maharashtra" />

            <Field label="Total Budget (₹)" required type="number"
              icon={<IndianRupee className="size-4 text-[#9CA3AF]" />}
              value={form.totalBudgetInr} onChange={set("totalBudgetInr")} placeholder="5000000" />

            <Field label="Progress Percent (%)" type="number"
              icon={<Clock className="size-4 text-[#9CA3AF]" />} suffix="%"
              value={form.progressPercent} onChange={set("progressPercent")} placeholder="0" />

            <Field label="Days On Site" type="number"
              icon={<Calendar className="size-4 text-[#9CA3AF]" />} suffix="days"
              value={form.daysOnSite} onChange={set("daysOnSite")} placeholder="0" />

            <Field label="Days Remaining" type="number"
              icon={<Hourglass className="size-4 text-[#9CA3AF]" />} suffix="days"
              value={form.daysRemaining} onChange={set("daysRemaining")} placeholder="0" />

            <Field label="Amount Paid (₹)" type="number"
              icon={<IndianRupee className="size-4 text-[#9CA3AF]" />}
              value={form.amountPaidInr} onChange={set("amountPaidInr")} placeholder="0" />

            <div className="flex flex-col gap-1.5">
              <Label text="Alert Text" />
              <div className="relative">
                <Bell className="absolute left-3 top-3 size-4 text-[#9CA3AF]" />
                <textarea
                  value={form.alertText}
                  onChange={(e) => set("alertText")(e.target.value)}
                  placeholder="Enter alert message (optional)"
                  rows={1}
                  className="w-full rounded-sm border border-[#E5E7EB] bg-[#FAFBFC] pl-10 pr-3 py-2.5 text-[13px] text-[#111111] placeholder:text-[#9CA3AF] shadow-[0_1px_2px_rgba(17,17,17,0.03)] outline-none transition-all resize-y focus:border-[#2E6BD6] focus:bg-white focus:ring-4 focus:ring-[#2E6BD6]/10"
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 px-7 py-4 border-t border-[#EEF0F3] bg-[#FAFBFC]">
            {error && (
              <p className="mr-auto text-[13px] font-medium text-[#DC2626]">{error}</p>
            )}
            <Button type="button" variant="secondary" onClick={onClose} className="rounded-sm">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="secondary"
              disabled={!isValid || submitting}
              className="rounded-sm bg-[#2E6BD6] text-white border-transparent hover:bg-[#2559B8] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {isEdit ? "Save Changes" : "Add Project"}
            </Button>
          </div>
        </form>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) setConfirmOpen(false); }}
          role="alertdialog"
          aria-modal="true"
          aria-label={isEdit ? "Confirm save changes" : "Confirm add project"}
        >
          <div className="w-full max-w-[380px] rounded-lg bg-white p-6 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5 animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]">
            <h3 className="text-[15px] font-semibold text-[#111111]">
              {isEdit ? "Save changes?" : "Add this project?"}
            </h3>
            <p className="text-[13px] text-[#6B7280] mt-1.5 leading-relaxed">
              {isEdit
                ? <>This will update <span className="font-medium text-[#374151]">{form.projectName || "this project"}</span> with your edits.</>
                : "A new project will be created with the details you entered."}
            </p>

            <div className="flex justify-end gap-2 mt-6">
              <Button
                type="button" variant="secondary" onClick={() => setConfirmOpen(false)}
                disabled={submitting} className="rounded-md"
              >
                Cancel
              </Button>
              <Button
                type="button" variant="secondary" onClick={doSave} disabled={submitting}
                className="rounded-md bg-[#2E6BD6] text-white border-transparent hover:bg-[#2559B8] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {isEdit ? "Save" : "Add"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <label className="text-[13px] font-semibold text-[#374151]">
      {text} {required && <span className="text-[#EF4444]">*</span>}
    </label>
  );
}

function Field({
  label, required, icon, suffix, type = "text", value, onChange, placeholder, inputRef,
}: {
  label: string; required?: boolean; icon?: React.ReactNode; suffix?: string;
  type?: string; value: string; onChange: (v: string) => void; placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label text={label} required={required} />
      <div className="relative">
        {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2">{icon}</span>}
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`h-11 w-full rounded-sm border border-[#E5E7EB] bg-[#FAFBFC] ${icon ? "pl-10" : "pl-3"} ${suffix ? "pr-12" : "pr-3"} text-[13px] text-[#111111] placeholder:text-[#9CA3AF] shadow-[0_1px_2px_rgba(17,17,17,0.03)] outline-none transition-all focus:border-[#2E6BD6] focus:bg-white focus:ring-4 focus:ring-[#2E6BD6]/10`}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#9CA3AF]">{suffix}</span>
        )}
      </div>
    </div>
  );
}

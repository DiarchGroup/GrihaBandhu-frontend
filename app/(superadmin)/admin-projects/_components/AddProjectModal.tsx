"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Building2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createProject, fetchMyOrganization, updateProject, type NewProjectPayload, type Organization, type Project, type UpdateProjectPayload } from "@/lib/projects";
import ProjectFormIllustration from "./ProjectFormIllustration";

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
  // The modal renders into document.body, escaping .dashboard-portal — its
  // persisted animation transform would otherwise make `fixed` resolve to it
  // instead of the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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

  if (!open || !mounted) return null;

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

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? "Edit project" : "Add project"}
    >
      <div className="relative flex h-full max-h-full w-full max-w-[1010px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
        {/* Warm top-edge glow, matching the reference's lit bezel. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] hover:bg-white/[0.06] hover:text-[#EDE7DE] transition-colors cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
            {/* Header + illustration share the left panel; hidden where the form needs the width. */}
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-6 py-7 lg:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Building2 className="size-[21px]" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    {isEdit ? "Edit Project" : "Project Information"}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-white/70!">
                    {isEdit ? "Update the fields below" : "Enter your details"}
                  </p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-6">
                <ProjectFormIllustration className="w-full max-w-[190px]" />
                <h3 className="mt-9 text-center font-[Canela,serif] text-[19px] font-bold leading-tight text-[#C9A24D]">
                  {isEdit ? "Update the details" : "Let's get started!"}
                </h3>
                <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-white/75">
                  {isEdit
                    ? "Adjust the project details — changes apply as soon as you save."
                    : "Fill in the project details to help us plan and track everything in one place."}
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Building2 className="size-[21px]" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    {isEdit ? "Edit Project" : "Project Information"}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-white/70!">
                    {isEdit ? "Update the fields below" : "Enter your details"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
                <Field label="Customer name" required
                  inputRef={firstFieldRef} value={form.customerName} onChange={set("customerName")}
                  placeholder="Eg:- John Doe" />

                <Field label="Email" required type="email"
                  value={form.clientEmail} onChange={set("clientEmail")}
                  placeholder="Eg:- johndoe11@gmail.com" />

                <Field label="Project manager user ID" required
                  value={form.projectManagerUserId} onChange={set("projectManagerUserId")}
                  placeholder="Eg:- user_01K…" />

                <Field label="Project name" required
                  value={form.projectName} onChange={set("projectName")}
                  placeholder="Eg:- Villa Patna" />

                <Field label="Location" required
                  value={form.location} onChange={set("location")}
                  placeholder="Eg:- Patna, Bihar" />

                <Field label="Total budget" required type="number"
                  value={form.totalBudgetInr} onChange={set("totalBudgetInr")}
                  placeholder="Eg:- ₹18,00,000" />

                <Field label="Progress percent" type="number" suffix="%"
                  value={form.progressPercent} onChange={set("progressPercent")}
                  placeholder="Eg:- 100" />

                <Field label="Days on site" type="number" suffix="days"
                  value={form.daysOnSite} onChange={set("daysOnSite")}
                  placeholder="Eg:- 365" />

                <Field label="Amount paid" type="number"
                  value={form.amountPaidInr} onChange={set("amountPaidInr")}
                  placeholder="Eg:- ₹24,759" />

                <Field label="Days remaining" type="number" suffix="days"
                  value={form.daysRemaining} onChange={set("daysRemaining")}
                  placeholder="Eg:- 365" />

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label text="Alert text" />
                  <textarea
                    value={form.alertText}
                    onChange={(e) => set("alertText")(e.target.value)}
                    placeholder="Eg:- Need premium exotic interior design for living room"
                    rows={2}
                    className="w-full resize-y rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 py-2.5 text-[13px] text-[#F3EEE6] placeholder:text-[#5F5A55] outline-none transition-colors focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Pinned outside the scroll area so the actions are never cropped. */}
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 px-4 pb-5 pt-1 sm:px-5">
            {error && (
              <p className="mr-auto text-[12.5px] font-medium text-[#F87171]">{error}</p>
            )}
            <Button
              type="button" variant="ghost" onClick={() => setForm({ ...EMPTY })}
              disabled={submitting}
              className="h-[46px] gap-2.5 rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#F04438] transition-colors hover:bg-[#282626] hover:text-[#F04438] disabled:opacity-50 cursor-pointer"
            >
              Clear
            </Button>
            <Button
              type="submit"
              disabled={!isValid || submitting}
              className="h-[46px] gap-2.5 rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[22px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save changes" : "Add project"}
            </Button>
          </div>
        </form>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 animate-[fadeIn_0.12s_ease-out]"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) setConfirmOpen(false); }}
          role="alertdialog"
          aria-modal="true"
          aria-label={isEdit ? "Confirm save changes" : "Confirm add project"}
        >
          <div className="w-full max-w-[390px] rounded-2xl bg-[#141210] p-6 ring-1 ring-[#C9A24D]/20 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)] animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]">
            <h3 className="text-[15.5px] font-semibold text-[#F3EEE6]">
              {isEdit ? "Save changes?" : "Add this project?"}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#9A928A]">
              {isEdit
                ? <>This will update <span className="font-medium text-[#C9A24D]">{form.projectName || "this project"}</span> with your edits.</>
                : "A new project will be created with the details you entered."}
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <Button
                type="button" variant="ghost" onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="h-10 rounded-full border border-white/[0.09] px-5 text-[13px] font-semibold text-[#C4BCB2] hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button" onClick={doSave} disabled={submitting}
                className="h-10 gap-2 rounded-full bg-[#C9A24D] px-6 text-[13px] font-semibold text-[#1A1409] hover:bg-[#D8B25C] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {isEdit ? "Save" : "Add"}
              </Button>
            </div>
          </div>
        </div>
      )}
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
  label, required, suffix, type = "text", value, onChange, placeholder, inputRef,
}: {
  label: string; required?: boolean; suffix?: string;
  type?: string; value: string; onChange: (v: string) => void; placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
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
          className={`h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] pl-3.5 ${suffix ? "pr-14" : "pr-3.5"} text-[13px] text-[#F3EEE6] placeholder:text-[#5F5A55] outline-none transition-colors focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#6F6862]">{suffix}</span>
        )}
      </div>
    </div>
  );
}

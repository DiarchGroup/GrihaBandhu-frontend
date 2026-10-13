"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Building2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createProject,
  fetchOrgMembers,
  fetchProjectContacts,
  projectContactsCache,
  updateProject,
  type DirectoryUser,
  type NewProjectPayload,
  type Project,
  type UpdateProjectPayload,
} from "@/lib/projects";
import DateField from "@/components/ui/date-field";
import { isBudgetExceededError } from "@/lib/budget-guard";
import { DEFAULT_PROJECT_STATUS, PROJECT_STATUSES, toProjectStatus } from "@/lib/project-status";
import {
  derivedDays, hasScheduleInput, toDateInputValue, totalDurationDays, validateSchedule,
} from "@/lib/schedule";
import SelectField from "@/components/ui/select-field";
import ProjectFormIllustration from "./ProjectFormIllustration";
import { markProjectDetailsFilled, markAdminCreatedProject } from "@/lib/demo";

// Numeric fields are kept as strings while typing and coerced on submit.
type NewProjectDraft = {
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
  startDate: string;
  endDate: string;
  status: string;
};

const EMPTY: NewProjectDraft = {
  customerName: "", clientEmail: "", projectManagerUserId: "",
  projectName: "", location: "",
  totalBudgetInr: "", progressPercent: "", daysOnSite: "", daysRemaining: "",
  amountPaidInr: "", alertText: "", startDate: "", endDate: "",
  // Matches the backend's own default when create omits the field.
  status: DEFAULT_PROJECT_STATUS,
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
    alertText: s(p.alertText),
    // Normalised to yyyy-mm-dd: <input type="date"> rejects a full timestamp.
    startDate: toDateInputValue(p.startDate),
    endDate: toDateInputValue(p.endDate),
    status: toProjectStatus(p.status) ?? DEFAULT_PROJECT_STATUS,
  };
}

// Required per CreateProjectDto (the *-marked fields). organizationId is NOT part
// of the create form — the org is the caller's own (GET /organizations/me). The
// numeric extras below are optional and omitted when blank.
const REQUIRED: (keyof NewProjectDraft)[] = [
  "customerName", "clientEmail", "projectManagerUserId", "projectName", "location",
  "totalBudgetInr",
];

// On edit, these two can't be prefilled: GET /projects/:id doesn't return
// client_email or project_manager_user_id. PATCH is partial, so a blank field
// means "leave unchanged" and is omitted — requiring them would block saving any
// other field behind retyping values we can't show.
const EDIT_OPTIONAL: (keyof NewProjectDraft)[] = ["clientEmail", "projectManagerUserId"];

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
  // Field-level, so it renders on "Amount paid" rather than the footer banner.
  const [amountPaidError, setAmountPaidError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Resolving the client email / manager id from the project's members.
  const [loadingContacts, setLoadingContacts] = useState(false);
  // The org's members — candidates for the project-manager field.
  const [members, setMembers] = useState<DirectoryUser[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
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
      setAmountPaidError(null);
      setConfirmOpen(false);
      const t = setTimeout(() => firstFieldRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [open, editProject]);

  // Org members feed the project-manager picker.
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingMembers(true);
    void fetchOrgMembers()
      .then((list) => { if (active) setMembers(list); })
      .finally(() => { if (active) setLoadingMembers(false); });
    return () => { active = false; };
  }, [open]);

  // GET /projects/:id omits client_email and project_manager_user_id, so on edit
  // they're resolved from the project's role assignments instead. Applied only
  // where the field is still blank, so anything already typed isn't overwritten
  // by a slower response.
  useEffect(() => {
    if (!open || !editProject) return;
    let active = true;
    setLoadingContacts(true);
    void fetchProjectContacts(editProject.id)
      .then((c) => {
        if (!active) return;
        setForm((f) => ({
          ...f,
          clientEmail: f.clientEmail || c.clientEmail || "",
          projectManagerUserId: f.projectManagerUserId || c.projectManagerUserId || "",
        }));
      })
      .finally(() => { if (active) setLoadingContacts(false); });
    return () => { active = false; };
  }, [open, editProject]);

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

  const set = (k: keyof NewProjectDraft) => (v: string) => {
    let nextVal = v;
    if (k === "projectName" && v.length > 0) {
      nextVal = v.charAt(0).toUpperCase() + v.slice(1);
    }
    setForm((f) => ({ ...f, [k]: nextVal }));
    // Either field can resolve the budget guard, so editing one clears it.
    if (k === "amountPaidInr" || k === "totalBudgetInr") setAmountPaidError(null);
  };

  // Blank is allowed on edit for the two unreturnable fields, but a value that
  // IS typed still has to be a valid email — PATCH validates the format.
  const email = form.clientEmail.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const required = isEdit ? REQUIRED.filter((k) => !EDIT_OPTIONAL.includes(k)) : REQUIRED;

  // A half-filled or reversed schedule is a 400 — block submit instead.
  const schedule = { startDate: form.startDate, endDate: form.endDate };
  const scheduleCheck = validateSchedule(schedule);
  const scheduleSet = scheduleCheck.ok && scheduleCheck.hasSchedule;
  // Locks on first touch, not on a valid pair: the backend will derive the day
  // counts either way, so editable inputs would invite discarded edits.
  const scheduleTouched = hasScheduleInput(schedule);
  const derived = scheduleSet ? derivedDays(form.startDate, form.endDate) : null;
  const durationDays = scheduleSet ? totalDurationDays(form.startDate, form.endDate) : null;

  // Only surfaces on the field the rule actually names.
  const scheduleError = (field: "startDate" | "endDate") =>
    !scheduleCheck.ok && scheduleCheck.field === field ? scheduleCheck.message : null;

  const isValid =
    required.every((k) => form[k].trim() !== "") &&
    (isEdit ? email === "" || emailOk : emailOk) &&
    scheduleCheck.ok;

  const contactHint = !isEdit
    ? undefined
    : loadingContacts
      ? "Looking this up from the project's team…"
      : "Leave blank to keep the current value.";

  // The resolved manager may not be in the org list (they could have left it),
  // so their id leads the options — otherwise the field would render blank and
  // look unset when it isn't.
  const pmId = form.projectManagerUserId.trim();
  const pmKnown = pmId !== "" && members.some((u) => u.id === pmId);

  // Name is the label, userId the value — that's what the DTO takes.
  const memberOptions = [
    ...(pmId !== "" && !pmKnown ? [{ value: pmId, label: pmId }] : []),
    ...members
      .map((u) => ({ value: u.id, label: u.name ?? u.email ?? u.id }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
  const pmHint = loadingContacts && isEdit
    ? "Looking this up from the project's team…"
    : pmId !== "" && !pmKnown
      ? `Currently ${pmId} - not in this organization's member list.`
      : isEdit
        ? "Leave blank to keep the current manager."
        : undefined;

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
    setAmountPaidError(null);

    // Budget guard goes on the field; everything else in the footer banner.
    const showSubmitError = (err: unknown) => {
      const message =
        err instanceof Error ? err.message : "Something went wrong. Please try again.";
      if (isBudgetExceededError(err)) setAmountPaidError(message);
      else setError(message);
    };

    // Only attach an optional numeric field when the user actually entered a value.
    const addOptional = (target: Record<string, unknown>) => {
      const opt = (k: "progressPercent" | "daysOnSite" | "daysRemaining" | "amountPaidInr") => {
        const raw = form[k].trim();
        if (raw !== "") target[k] = Number(raw);
      };
      opt("progressPercent");
      // Omitted with a schedule set — the backend derives them from the dates.
      if (!scheduleSet) {
        opt("daysOnSite");
        opt("daysRemaining");
      }
      opt("amountPaidInr");
      if (form.alertText.trim()) target.alertText = form.alertText.trim();
      // Both or neither — validateSchedule already rejected a half-filled pair.
      if (scheduleSet) {
        target.startDate = form.startDate.trim();
        target.endDate = form.endDate.trim();
      }
      // Only the canonical values; anything else the backend 400s on.
      const status = toProjectStatus(form.status);
      if (status) target.status = status;
    };

    if (isEdit && editProject) {
      // Exactly UpdateProjectDto. organizationId is deliberately absent — it's
      // not in that DTO (a project can't be moved between orgs via PATCH), and
      // sending it risks a whitelist rejection.
      const formattedName = form.projectName.trim()
        ? form.projectName.trim().charAt(0).toUpperCase() + form.projectName.trim().slice(1)
        : "";
      const payload: UpdateProjectPayload = {
        customerName: form.customerName.trim(),
        projectName: formattedName,
        location: form.location.trim(),
        totalBudgetInr: Number(form.totalBudgetInr),
      };
      // Only when actually filled in: the API doesn't return these, so blank
      // means "unchanged". Sending "" would fail the DTO's email/minLength rules.
      if (form.clientEmail.trim()) payload.clientEmail = form.clientEmail.trim();
      if (form.projectManagerUserId.trim()) {
        payload.projectManagerUserId = form.projectManagerUserId.trim();
      }
      addOptional(payload);
      // Sent even when blank, unlike on create: clearing the field is how an
      // existing alert is removed, and omitting it would leave the old text.
      payload.alertText = form.alertText.trim();

      try {
        await updateProject(editProject.id, payload);
        markProjectDetailsFilled(editProject.id);
        markAdminCreatedProject(
          editProject.id,
          formattedName,
          form.customerName,
          form.location,
          Number(form.totalBudgetInr),
          form.clientEmail
        );
        if (form.clientEmail.trim()) {
          projectContactsCache.set(editProject.id, {
            clientEmail: form.clientEmail.trim(),
            memberEmails: [form.clientEmail.trim()],
          });
        }
        setSubmitting(false);
        setConfirmOpen(false);
        onSaved?.();
        onClose();
      } catch (err) {
        setSubmitting(false);
        setConfirmOpen(false);
        showSubmitError(err);
      }
      return;
    }

    // organizationId is NOT part of CreateProjectDto (the backend whitelist rejects it);
    // the org is derived server-side, so only collect it in the form for UX.
    const formattedName = form.projectName.trim()
      ? form.projectName.trim().charAt(0).toUpperCase() + form.projectName.trim().slice(1)
      : "";
    const payload: NewProjectPayload = {
      customerName: form.customerName.trim(),
      clientEmail: form.clientEmail.trim(),
      projectManagerUserId: form.projectManagerUserId.trim(),
      projectName: formattedName,
      location: form.location.trim(),
      totalBudgetInr: Number(form.totalBudgetInr),
    };
    addOptional(payload);

    try {
      const created = await createProject(payload);
      const pid = (created as any)?.id ?? form.projectName;
      markProjectDetailsFilled(pid);
      markAdminCreatedProject(
        pid,
        form.projectName,
        form.customerName,
        form.location,
        Number(form.totalBudgetInr),
        form.clientEmail
      );
      if (form.clientEmail.trim()) {
        projectContactsCache.set(pid, {
          clientEmail: form.clientEmail.trim(),
          memberEmails: [form.clientEmail.trim()],
        });
      }
      setSubmitting(false);
      setConfirmOpen(false);
      onSaved?.();
      onClose();
    } catch (err) {
      setSubmitting(false);
      setConfirmOpen(false);
      showSubmitError(err);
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
      <div className="relative flex h-full max-h-full w-full max-w-[1010px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:max-h-[min(680px,calc(100vh-2rem))] sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
        {/* Warm top-edge glow, matching the reference's lit bezel. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] hover:bg-white/[0.06] hover:text-[#EDE7DE] transition-colors cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* The grid itself doesn't scroll — the right column does, so the left
              panel stays put instead of sliding away with the fields. Below lg
              the aside is hidden and the single column scrolls as before. */}
          <div className="grid min-h-0 flex-1 gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
            {/* Header + illustration share the left panel; hidden where the form needs the width. */}
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-6 py-7 lg:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-white ring-1 ring-white/10">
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

              {/* min-h-0 so the illustration shrinks with the panel instead of
                  forcing it taller than the capped dialog. */}
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-4">
                <ProjectFormIllustration className="w-full max-w-[170px]" />
                <h3 className="mt-6 text-center font-[Canela,serif] text-[19px] font-bold leading-tight text-[#C9A24D]">
                  {isEdit ? "Update the details" : "Let's get started!"}
                </h3>
                <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-white/75">
                  {isEdit
                    ? "Adjust the project details - changes apply as soon as you save."
                    : "Fill in the project details to help us plan and track everything in one place."}
                </p>
              </div>
            </aside>

            {/* no-scrollbar: this column still scrolls when the fields overflow,
                but without the chrome bar, matching the other admin modals. */}
            <div className="no-scrollbar flex min-w-0 min-h-0 flex-col overflow-y-auto">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-white ring-1 ring-white/10">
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

                {/* Not marked required on edit: the project payload omits these
                    two, so they're resolved from the members list instead - and
                    a blank still means "keep whatever is stored" if it can't be. */}
                <Field label="Email" required={!isEdit} type="email"
                  value={form.clientEmail} onChange={set("clientEmail")}
                  placeholder="Eg:- johndoe11@gmail.com"
                  hint={contactHint} />

                {/* Picks a person by name; the value is the userId the DTO
                    takes. Sourced from the caller's organization, since a PM
                    must already be a member of it. */}
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Project manager" required={!isEdit} />
                  <SelectField
                    value={form.projectManagerUserId}
                    onChange={set("projectManagerUserId")}
                    options={memberOptions}
                    disabled={loadingMembers || memberOptions.length === 0}
                    placeholder={
                      loadingMembers
                        ? "Loading members…"
                        : memberOptions.length === 0
                          ? "No organization members available"
                          : "Select a project manager"
                    }
                    ariaLabel="Project manager"
                  />
                  {pmHint && <p className="text-[11.5px] leading-snug text-white/45">{pmHint}</p>}
                </div>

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

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Status" />
                  <SelectField
                    value={form.status}
                    onChange={set("status")}
                    options={PROJECT_STATUSES.map((o) => ({ value: o, label: o }))}
                    placeholder="Select a status"
                    ariaLabel="Status"
                  />
                  <p className="text-[11.5px] leading-snug text-white/45">
                    Set manually - it won't follow progress or dates.
                  </p>
                </div>

                <DateFieldRow label="Start date"
                  value={form.startDate} onChange={set("startDate")}
                  max={form.endDate || undefined}
                  error={scheduleError("startDate")}
                  hint="Optional. Set both dates to derive the day counts." />

                <DateFieldRow label="End date"
                  value={form.endDate} onChange={set("endDate")}
                  // Can't end before it starts.
                  min={form.startDate || undefined}
                  // Pinned below: sitting low in the form, auto-detection flips
                  // it upward, where it covers the Start date field above.
                  placement="down"
                  error={scheduleError("endDate")} />

                {/* Read-only once a schedule is in play: the backend computes
                    these from the dates, so an editable input would show a
                    number it's about to overwrite. */}
                <Field label="Days on site" type="number" suffix="days"
                  value={scheduleSet ? String(derived?.daysOnSite ?? "") : form.daysOnSite}
                  onChange={set("daysOnSite")}
                  disabled={scheduleTouched}
                  hint={scheduleTouched ? "Derived from the schedule." : undefined}
                  placeholder="Eg:- 365" />

                <Field label="Amount paid" type="number"
                  value={form.amountPaidInr} onChange={set("amountPaidInr")}
                  error={amountPaidError}
                  placeholder="Eg:- ₹24,759" />

                <Field label="Days remaining" type="number" suffix="days"
                  value={scheduleSet ? String(derived?.daysRemaining ?? "") : form.daysRemaining}
                  onChange={set("daysRemaining")}
                  disabled={scheduleTouched}
                  hint={
                    scheduleTouched
                      ? durationDays !== null
                        ? `Derived - ${durationDays} day schedule.`
                        : "Derived from the schedule."
                      : undefined
                  }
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

          {/* Pinned outside the scroll area so the actions are never cropped.
              No flex-wrap: an error long enough to fill the row would otherwise
              push the buttons onto their own lines and shift the actions. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-4 pb-5 pt-1 sm:px-5">
            {/* Takes only the leftover width and wraps within it. */}
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F87171]">{error}</p>
            )}
            <div className="flex shrink-0 items-center gap-3">
              <Button
                type="button" variant="ghost"
                // On edit this reverts to the loaded project — emptying the form
                // would drop the required values and leave Save stuck disabled.
                onClick={() => setForm(editProject ? draftFromProject(editProject) : { ...EMPTY })}
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#F04438] transition-colors hover:bg-[#282626] hover:text-[#F04438] disabled:opacity-50 cursor-pointer"
              >
                {isEdit ? "Reset" : "Clear"}
              </Button>
              <Button
                type="submit"
                disabled={!isValid || submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[22px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {isEdit ? "Save changes" : "Add project"}
              </Button>
            </div>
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

// DateField in Field's label/hint/error frame — the native picker's popup
// can't be styled.
function DateFieldRow({
  label, value, onChange, min, max, hint, error, placement,
}: {
  label: string; value: string; onChange: (v: string) => void;
  min?: string; max?: string; hint?: string; error?: string | null;
  placement?: "auto" | "down" | "up";
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label text={label} />
      <DateField
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        placement={placement}
        placeholder="Select a date"
        ariaLabel={label}
      />
      {error ? (
        <p className="text-[11.5px] font-medium leading-snug text-[#F87171]">{error}</p>
      ) : (
        hint && <p className="text-[11.5px] leading-snug text-white/45">{hint}</p>
      )}
    </div>
  );
}

function Field({
  label, required, suffix, type = "text", value, onChange, placeholder, inputRef, hint, error,
  disabled, min, max,
}: {
  label: string; required?: boolean; suffix?: string;
  type?: string; value: string; onChange: (v: string) => void; placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>; hint?: string;
  // Field-level validation message; reddens the border and replaces the hint.
  error?: string | null;
  // Disabled rather than hidden, so the derived number stays visible.
  disabled?: boolean;
  min?: string; max?: string;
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
          min={min}
          max={max}
          className={`h-10 w-full rounded-xl border pl-3.5 ${suffix ? "pr-14" : "pr-3.5"} text-[13px] placeholder:text-[#5F5A55] outline-none transition-colors ${
            disabled
              ? "cursor-not-allowed border-white/[0.05] bg-[#0F0E0D] text-[#8A8178]"
              : error
                ? "border-[#F87171]/70 bg-[#131211] text-[#F3EEE6] focus:border-[#F87171] focus:ring-2 focus:ring-[#F87171]/15"
                : "border-white/[0.07] bg-[#131211] text-[#F3EEE6] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
          }`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#6F6862]">{suffix}</span>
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

"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, UserPlus, X } from "lucide-react";
import { PROJECT_ROLES, fetchProjectRoles, type ProjectRole } from "@/lib/project-roles";
import { fetchOrgMembers, type DirectoryUser } from "@/lib/projects";
import SelectField from "@/components/ui/select-field";
import ProjectFormIllustration from "@/app/(orgadmin)/orgadmin-projects/_components/ProjectFormIllustration";

// Exactly AddProjectMemberDto (POST /projects/:projectId/members) — both are ids
// of existing records, not free text. projectId isn't part of the DTO; it's the
// path parameter identifying which project, so it's collected only when the
// caller spans more than one.
export type NewUser = {
  userId: string;
  roleId: string;
  projectId: string;
};

const EMPTY: NewUser = { userId: "", roleId: "", projectId: "" };

export default function AddUserModal({
  open, projects, onClose, onSubmit,
}: {
  open: boolean;
  projects: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (user: NewUser) => Promise<void> | void;
}) {
  const [form, setForm] = useState<NewUser>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The org's members — the people who can be assigned a project role.
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  // GET /roles, with the static list standing in until it resolves.
  const [roles, setRoles] = useState<readonly ProjectRole[]>(PROJECT_ROLES);
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would otherwise make `fixed` resolve to it instead of
  // the viewport and push the dialog off-centre. Same guard as AddProjectModal.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Callers pass a fresh `projects` array literal each render, so depend on the
  // resolved id rather than the array — the latter would reset the form on every
  // keystroke.
  const soleProjectId = projects.length === 1 ? projects[0].id : "";

  const projectOptions = useMemo(
    () => projects.map((p) => ({ value: p.id, label: p.name })),
    [projects],
  );

  // Reset and focus each time the modal opens. With a single project (the
  // project-scoped views) there's nothing to choose, so preselect it rather than
  // making the user pick the only option.
  useEffect(() => {
    if (!open) return;
    setForm(soleProjectId ? { ...EMPTY, projectId: soleProjectId } : EMPTY);
    setError(null);
    setSubmitting(false);
  }, [open, soleProjectId]);

  // Org members feed the picker; roles feed the role dropdown. Both are cached
  // and degrade to an empty list rather than throwing.
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingMembers(true);
    void fetchOrgMembers()
      .then((list) => { if (active) setUsers(list); })
      .finally(() => { if (active) setLoadingMembers(false); });
    void fetchProjectRoles().then((list) => { if (active) setRoles(list); });
    return () => { active = false; };
  }, [open]);

  const roleOptions = useMemo(
    () => roles.map((r) => ({ value: r.id, label: r.label })),
    [roles],
  );

  // Name is the label, userId the value — that's what AddProjectMemberDto takes.
  // Sorted by display name so the list is scannable.
  const memberOptions = useMemo(
    () =>
      [...users]
        .sort((a, b) =>
          (a.name ?? a.email ?? a.id).localeCompare(b.name ?? b.email ?? b.id))
        .map((u) => ({ value: u.id, label: u.name ?? u.email ?? u.id })),
    [users],
  );

  const selectedUser = users.find((u) => u.id === form.userId);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  // Lock background scroll while the dialog is up, matching AddProjectModal.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open || !mounted) return null;

  const set = (k: keyof NewUser) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    // Only the AddProjectMemberDto fields (+ the project the call is scoped to)
    // are required; the rest are display-only.
    if (!form.userId.trim()) return setError("Pick a member.");
    if (!form.roleId.trim()) return setError("Pick a role.");
    if (!form.projectId) return setError("Pick a project.");

    setError(null);
    setSubmitting(true);
    try {
      // Trimmed — a pasted id with surrounding whitespace fails DTO validation.
      await onSubmit({ ...form, userId: form.userId.trim() });
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't add this user. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Invite team member"
    >
      {/* Narrower than the project modal — this form is two fields, not nine. */}
      <div className="relative flex h-full max-h-full w-full max-w-[700px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] animate-[fadeIn_0.15s_ease-out] sm:h-auto sm:rounded-3xl">
        {/* Warm top-edge glow, matching the other modals' lit bezel. */}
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
            {/* Illustration panel — hidden where the form needs the width. */}
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-5 py-6 lg:flex">
              {/* Icon left, title over subtitle — the AddProjectModal header shape. */}
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <UserPlus className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  {/* "Invite member" over "Invite team member": the longer title
                      wraps beside the icon at this column width. */}
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    Invite member
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Pick a member and role</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-5">
                <ProjectFormIllustration className="w-full max-w-[158px]" />
                <h3 className="mt-6 text-center font-[Canela,serif] text-[17px] font-bold leading-tight text-[#C9A24D]">
                  Invite Team Members
                </h3>
                <p className="mt-2 text-center text-[12px] leading-relaxed text-white/75">
                  Grant secure access to your construction workspace.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <UserPlus className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">Invite team member</h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Pick a member and role</p>
                </div>
              </div>

              {/* Just the two DTO fields — a single column keeps them from
                  sitting as a lone pair in a half-empty two-column grid. */}
              <div className="grid grid-cols-1 gap-5">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Member" required />
                  {/* Picks a person by name; the userId the DTO wants is the
                      option's value. Sourced from the caller's organization,
                      since a project member must already belong to it. */}
                  <SelectField
                    value={form.userId}
                    onChange={set("userId")}
                    options={memberOptions}
                    disabled={loadingMembers || memberOptions.length === 0}
                    placeholder={
                      loadingMembers
                        ? "Loading members…"
                        : memberOptions.length === 0
                          ? "No organization members available"
                          : "Select a member"
                    }
                    ariaLabel="Member"
                  />
                  {/* Two people can share a name, so the email disambiguates. */}
                  {selectedUser?.email && selectedUser.name && (
                    <p className="truncate text-[11.5px] leading-snug text-white/45">
                      {selectedUser.email}
                    </p>
                  )}
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Role" required />
                  <SelectField
                    value={form.roleId}
                    onChange={set("roleId")}
                    options={roleOptions}
                    placeholder="Select a role"
                    ariaLabel="Role"
                  />
                </div>

                {/* Path parameter, not a DTO field: shown only when the caller
                    spans several projects. Project-scoped views preselect it. */}
                {projects.length > 1 && (
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label text="Project" required />
                    <SelectField
                      value={form.projectId}
                      onChange={set("projectId")}
                      options={projectOptions}
                      placeholder="Select a project"
                      ariaLabel="Project"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pinned outside the scroll area so the actions are never cropped.
              No flex-wrap: an error long enough to fill the row would otherwise
              push the buttons onto their own lines and shift the actions. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-4 pb-5 pt-1 sm:px-5">
            {/* Takes only the leftover width and wraps within it. */}
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F04438]">
                {error}
              </p>
            )}
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                // Keep the preselected project — clearing it would leave the form
                // unsubmittable with no visible way to fix it.
                onClick={() => {
                  setForm(soleProjectId ? { ...EMPTY, projectId: soleProjectId } : EMPTY);
                  setError(null);
                }}
                disabled={submitting}
                className="h-10 whitespace-nowrap rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] transition-colors hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Invite Team Member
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

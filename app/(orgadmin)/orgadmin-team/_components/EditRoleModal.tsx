"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, UserCog, X } from "lucide-react";
import {
  PROJECT_ROLES, fetchProjectRoles, isAssignableRole, type ProjectRole,
} from "@/lib/project-roles";
import SelectField from "@/components/ui/select-field";
import ProjectFormIllustration from "@/app/(orgadmin)/orgadmin-projects/_components/ProjectFormIllustration";

// The member being edited. Only roleId is editable — UpdateProjectMemberDto
// accepts roleId alone, and name/email/phone live on the user record, not the
// assignment. Those are still shown so the form identifies who is being changed
// rather than just asking for a role in the abstract. userId isn't displayed
// (it's an opaque WorkOS id); the caller uses it as the PATCH path parameter.
export type EditableMember = {
  userId: string;
  roleId: string;
  role: string;
  name: string;
  email: string;
  phone: string;
};

export default function EditRoleModal({
  open, member, onClose, onSubmit,
}: {
  open: boolean;
  member: EditableMember | null;
  onClose: () => void;
  onSubmit: (roleId: string) => Promise<void> | void;
}) {
  const [roleId, setRoleId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // GET /roles, with the static list standing in until it resolves.
  const [roles, setRoles] = useState<readonly ProjectRole[]>(PROJECT_ROLES);
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would otherwise make `fixed` resolve to it instead of
  // the viewport and push the dialog off-centre. Same guard as AddUserModal.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Seed from the member each time the dialog opens for a different row.
  useEffect(() => {
    if (!open || !member) return;
    setRoleId(member.roleId);
    setError(null);
    setSubmitting(false);
  }, [open, member]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void fetchProjectRoles().then((list) => { if (active) setRoles(list); });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  // Lock background scroll while the dialog is up, matching AddUserModal.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open || !mounted || !member) return null;

  const unchanged = roleId === member.roleId;
  // A role outside the six PATCH accepts can't be reassigned — the caller
  // already blocks the edit action, so this only guards other entry points.
  const locked = !isAssignableRole(member.roleId);

  // The locked role leads the list so the field shows it rather than reading
  // blank; it isn't selectable anyway, since the control is disabled.
  const roleOptions = [
    ...(locked ? [{ value: member.roleId, label: member.role }] : []),
    ...roles.map((r) => ({ value: r.id, label: r.label })),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || locked) return;
    if (!roleId) return setError("Pick a role.");
    // Saving the current role would be a no-op PATCH.
    if (unchanged) return setError("Pick a different role, or close this form.");

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(roleId);
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't update the role. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Edit member role"
    >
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
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <UserCog className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    Edit role
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Change their access</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-5">
                <ProjectFormIllustration className="w-full max-w-[158px]" />
                <h3 className="mt-6 text-center font-[Canela,serif] text-[17px] font-bold leading-tight text-[#C9A24D]">
                  Project Role
                </h3>
                <p className="mt-2 text-center text-[12px] leading-relaxed text-white/75">
                  A role sets what this member can see and do on the project.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <UserCog className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">Edit role</h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Change their access</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5">
                {/* Read-only context: who this is. Rendered as disabled fields
                    rather than plain text so the form reads as one set of
                    member details, with only the role actually editable. */}
                <ReadOnlyField label="Name" value={member.name} />
                <ReadOnlyField label="Email" value={member.email} />
                <ReadOnlyField label="Phone number" value={member.phone} />

                <div className="flex min-w-0 flex-col gap-1.5">
                  <label className="text-[12.5px] font-medium text-white/85">
                    Role <span className="text-[#F04438]">*</span>
                  </label>
                  <SelectField
                    value={roleId}
                    onChange={(v) => { setRoleId(v); setError(null); }}
                    disabled={submitting || locked}
                    options={roleOptions}
                    placeholder="Select a role"
                    ariaLabel="Role"
                  />
                  <p className="text-[11.5px] leading-snug text-white/45">
                    {locked
                      ? `${member.role} isn't an assignable project role — it can't be changed here.`
                      : `Currently ${member.role}.`}
                  </p>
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
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F04438]">
                {error}
              </p>
            )}
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-10 whitespace-nowrap rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] transition-colors hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || unchanged || locked}
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Save role
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

// Shown, not editable: these come from the user record, which this endpoint
// can't change. aria-disabled + readOnly keeps it out of the tab order's way
// while still being selectable for copy.
function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className="text-[12.5px] font-medium text-white/55">{label}</label>
      <input
        value={value}
        readOnly
        tabIndex={-1}
        aria-readonly="true"
        className="h-10 w-full cursor-default truncate rounded-xl border border-white/[0.05] bg-[#0F0E0D] px-3.5 text-[13px] text-white/60 outline-none"
      />
    </div>
  );
}

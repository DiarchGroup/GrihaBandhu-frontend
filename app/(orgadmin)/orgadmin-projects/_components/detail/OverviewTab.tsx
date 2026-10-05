"use client";

import { memo, useCallback, useEffect, useState } from "react";
import {
  Home, Activity, UserPlus, Search, Loader2,
  Briefcase, Hash, User, Building2, MapPin, CalendarDays, CalendarCheck, AlertCircle, FileText, Unlock, Check,
} from "lucide-react";
import { inr, mapThumbnail, type ProjectModel } from "./data";
import { Card, Panel, InfoRow, GoldButton, StatusBadge } from "./shared";
import AddUserModal from "@/app/(orgadmin)/orgadmin-team/_components/AddUserModal";
import EditRoleModal from "@/app/(orgadmin)/orgadmin-team/_components/EditRoleModal";
import {
  fetchProjectMembersWithUsers, addProjectMemberByEmail, updateProjectMemberRole,
  removeProjectMember, invalidateUserCache, invalidateProjectCache, type ProjectMember,
} from "@/lib/projects";
import { markProjectDetailsFilled, markAdminCreatedProject } from "@/lib/demo";
import { isAssignableRole, roleLabel } from "@/lib/project-roles";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { isOrgAdminUser } from "@/lib/roles";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { toCamelCase } from "@/lib/utils";

type PersonRow = {
  userId: string;
  roleId: string;
  role: string;
  name: string;
  email: string;
  phone: string;
};

function toRow(m: ProjectMember): PersonRow {
  return {
    userId: m.userId,
    roleId: m.roleId,
    // Prefer the backend's own role name; fall back to labelling the id.
    role: m.roleName || roleLabel(m.roleId),
    name: m.name || (m.email && m.email !== "—" ? m.email.split("@")[0] : "") || m.roleName || "Team Member",
    email: m.email || "—",
    phone: m.phone || "—",
  };
}

// The project's client/homeowner is who the project is for, so their row leads
// regardless of the order the API returns assignments in. Matched on role id or
// name, since that role isn't among the assignable ids.
function isClientRow(p: PersonRow): boolean {
  return /client|homeowner/i.test(p.roleId) || /client|homeowner/i.test(p.role);
}

// Client first, then everyone else in the order the API sent them — that order
// is meaningful (assignment order), so it isn't otherwise disturbed.
function sortPeople(rows: PersonRow[]): PersonRow[] {
  const clients = rows.filter(isClientRow);
  const rest = rows.filter((p) => !isClientRow(p));
  return [...clients, ...rest];
}

export default function OverviewTab({
  m, projectId, projectName,
}: {
  m: ProjectModel;
  // Passed separately because the People & Roles calls need it even when the
  // model isn't built yet; same value as ProjectModel.projectId.
  projectId?: string;
  projectName?: string;
}) {
  const [peopleQuery, setPeopleQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [people, setPeople] = useState<PersonRow[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [peopleError, setPeopleError] = useState<string | null>(null);

  // The member whose role is being edited — drives EditRoleModal.
  const [editing, setEditing] = useState<PersonRow | null>(null);

  const [removing, setRemoving] = useState<PersonRow | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const [unlocking, setUnlocking] = useState(false);
  const [unlockedSuccess, setUnlockedSuccess] = useState(false);

  const handleUnlockProject = async () => {
    const targetId = projectId || m.projectId;
    if (!targetId || unlocking) return;
    setUnlocking(true);
    try {
      markProjectDetailsFilled(targetId);
      markAdminCreatedProject(targetId, projectName || m.name);
      invalidateProjectCache();
      try {
        await fetch(`/api/v1/projects/${encodeURIComponent(targetId)}/convert-to-regular`, {
          method: "POST",
          credentials: "include",
        });
      } catch {
        // ignore
      }
      setUnlockedSuccess(true);
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch {
      // fallback
    } finally {
      setUnlocking(false);
    }
  };

  const loadMembers = useCallback(async () => {
    if (!projectId) return;
    setLoadingPeople(true);
    setPeopleError(null);
    try {
      const members = await fetchProjectMembersWithUsers(projectId, { enrich: true });
      setPeople(sortPeople(members.map(toRow)));
    } catch (err) {
      setPeopleError(err instanceof Error ? err.message : "Couldn't load team members.");
      setPeople([]);
    } finally {
      setLoadingPeople(false);
    }
  }, [projectId]);

  useEffect(() => { void loadMembers(); }, [loadMembers]);

  async function confirmRemove() {
    if (!projectId || !removing || removeBusy) return;
    setRemoveBusy(true);
    setRemoveError(null);
    try {
      await removeProjectMember(projectId, removing.userId);
      setRemoving(null);
      await loadMembers();
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Couldn't remove this member.");
    } finally {
      setRemoveBusy(false);
    }
  }

  // Stable identity, or the inline arrow would make PeopleTable's memo useless.
  const handleRemovePerson = useCallback((person: PersonRow) => {
    setRemoveError(null);
    setRemoving(person);
  }, []);

  const q = peopleQuery.trim().toLowerCase();
  const visiblePeople = q
    ? people.filter((p) => [p.role, p.name, p.email, p.phone].some((v) => v.toLowerCase().includes(q)))
    : people;

  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          title="Project Information"
          subtitle="Overview and key details of the project"
          icon={<Home className="size-4" strokeWidth={1.75} />}
        >
          <Panel className="px-2 py-2">
            {/* Two columns split by a hairline; rows split by another. */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x sm:divide-white/[0.06]">
              <InfoRow label="Project Name" value={toCamelCase(m.name)} icon={<Briefcase className="size-4" strokeWidth={1.75} />} />
              <InfoRow label="Customer" value={toCamelCase(m.customer)} icon={<User className="size-4" strokeWidth={1.75} />} />
            </dl>
            <div className="mx-3 h-px bg-white/[0.06]" />



            <dl className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x sm:divide-white/[0.06]">
              <InfoRow label="Organization" value={m.organization} icon={<Building2 className="size-4" strokeWidth={1.75} />} />
              <InfoRow
                label="Status"
                value={<StatusBadge status={m.status} bold />}
                icon={<Activity className="size-4" strokeWidth={1.75} />}
              />
            </dl>
            <div className="mx-3 h-px bg-white/[0.06]" />

            {/* Location spans the full width and carries the map thumbnail. */}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.05] text-[#C9A24D]">
                <MapPin className="size-4" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <dt className="text-[12px] text-white/50">Location</dt>
                <dd className="mt-1 font-[Canela,serif] text-[14px] font-bold text-white! capitalize">{toCamelCase(m.location)}</dd>
              </span>
              <img
                src={mapThumbnail(m.location)}
                alt=""
                aria-hidden
                className="hidden sm:block h-12 w-24 shrink-0 rounded-lg border border-white/[0.08] object-cover"
              />
            </div>

            {/* Full width: the alert is a sentence, so it wraps rather than truncating. */}
            {m.alert && (
              <>
                <div className="mx-3 h-px bg-white/[0.06]" />
                <InfoRow
                  label="Description"
                  value={m.alert}
                  wrap
                  icon={<FileText className="size-4" strokeWidth={1.75} />}
                />
              </>
            )}
          </Panel>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2 text-[12px] text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" strokeWidth={1.75} />
              Start Date :- <span className="font-semibold text-white/85">{m.startDate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck className="size-3.5" strokeWidth={1.75} />
              Expected Date :- <span className="font-semibold text-white/85">{m.endDate}</span>
            </span>
            {m.durationDays !== null && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" strokeWidth={1.75} />
                Duration :- <span className="font-semibold text-white/85">{m.durationDays} days</span>
              </span>
            )}
          </div>
        </Card>

        <Card title="Key metrics" icon={<Activity className="size-4" strokeWidth={1.75} />}>
          <Panel className="flex items-center gap-4 px-4 py-3.5">
            <span className="shrink-0 leading-tight">
              <span className="block text-[12px] text-white/50">Progress</span>
              <span className="mt-0.5 block text-[14px] font-bold text-white">{m.progress}%</span>
            </span>
            <ProgressMeter percent={m.progress} />
          </Panel>

          <div className="mt-3 grid grid-cols-2 divide-x divide-white/[0.06]">
            <div className="px-4 py-1">
              <p className="text-[12px] text-white/50">Days on site</p>
              <p className="mt-1 text-[15px] font-bold text-white">
                {m.daysOnSite}<span className="ml-1.5 text-[11px] font-medium text-white/40">Days</span>
              </p>
            </div>
            <div className="px-4 py-1">
              <p className="text-[12px] text-white/50">Days left</p>
              <p className="mt-1 text-[15px] font-bold text-white">
                {m.daysLeft}<span className="ml-1.5 text-[11px] font-medium text-white/40">Days</span>
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            <Panel className="flex items-center justify-between px-4 py-3.5">
              <span className="inline-flex items-center gap-2.5 text-[12.5px] text-white/70">
                <Wallet2 /> Amount paid
              </span>
              <span className="text-[13px] font-bold text-white">{inr(m.amountPaid)}</span>
            </Panel>
            <Panel className="flex items-center justify-between px-4 py-3.5">
              <span className="inline-flex items-center gap-2.5 text-[12.5px] text-white/70">
                <Rupee /> Total Budget
              </span>
              <span className="text-[13px] font-bold text-white">{inr(m.totalBudget)}</span>
            </Panel>
            <div className="flex items-center justify-between rounded-xl border border-[#C9A24D]/40 bg-[#C9A24D]/[0.06] px-4 py-3.5">
              <span className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-[#C9A24D]">
                <AlertCircle className="size-4" strokeWidth={1.75} /> Pending Amount
              </span>
              <span className="text-[13px] font-bold text-[#C9A24D]">{inr(m.pending)}</span>
            </div>
          </div>
        </Card>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)]">
        <header className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 sm:py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-[Canela,serif] text-[15px] font-bold text-white! shrink-0">People &amp; Roles</h2>
          <div className="flex flex-wrap items-center gap-2.5 sm:ml-auto">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-white/35" />
              <input
                value={peopleQuery}
                onChange={(e) => setPeopleQuery(e.target.value)}
                placeholder="Search by name, phone number or email"
                className="h-10 w-full sm:w-[280px] lg:w-[330px] rounded-full border border-white/[0.09] bg-[#161514] pl-10 pr-4 text-[12.5px] text-white outline-none transition-colors placeholder:text-white/40 focus:border-[#C9A24D]/50"
              />
            </div>
            {/* Inviting POSTs to /projects/:projectId/members, so it needs the
                real id — hidden rather than shown broken without one. */}
            {projectId && (
              <GoldButton onClick={() => setInviteOpen(true)}>
                <UserPlus className="size-3.5" strokeWidth={2} /> Invite Team Member
              </GoldButton>
            )}
          </div>
        </header>

        {/* The full team always renders; the page scrolls rather than the table,
            so no row sits hidden behind an inner scrollbar. x-only overflow
            keeps the narrow-viewport horizontal scroll for min-w-[720px]. */}
        <PeopleTable
          loading={loadingPeople}
          error={peopleError}
          onRetry={loadMembers}
          people={people}
          visiblePeople={visiblePeople}
          onEdit={setEditing}
          onRemove={handleRemovePerson}
        />
      </section>

      <AddUserModal
        open={inviteOpen}
        projects={projectId ? [{ id: projectId, name: projectName ?? m.name }] : []}
        onClose={() => setInviteOpen(false)}
        onSubmit={async (u) => {
          if (!projectId) throw new Error("Missing project id.");
          // Throwing keeps the modal open and surfaces the message inline.
          await addProjectMemberByEmail(projectId, { email: u.email, roleId: u.roleId });
          // The invitee may be new to the directory — refetch it, or their row
          // would show the raw userId until the cache expires.
          invalidateUserCache();
          await loadMembers();
        }}
      />

      <EditRoleModal
        open={editing !== null}
        member={editing}
        onClose={() => setEditing(null)}
        onSubmit={async (roleId) => {
          if (!projectId || !editing) throw new Error("Missing project id.");
          // Throwing keeps the modal open and surfaces the message inline.
          await updateProjectMemberRole(projectId, editing.userId, roleId);
          await loadMembers();
        }}
      />

      {removing && (
        <ConfirmDeleteModal
          eyebrow="Remove member"
          title="Remove this member from the project?"
          confirmLabel="Remove"
          body={
            <>
              <span className="font-medium text-white/85">{removing.name}</span> will lose{" "}
              {removing.role === "—" ? "their role" : `their ${removing.role} role`} on this
              project. You can invite them again later.
            </>
          }
          error={removeError}
          busy={removeBusy}
          onCancel={() => setRemoving(null)}
          onConfirm={() => void confirmRemove()}
        />
      )}
    </>
  );
}

// The project's real backend id. Monospaced and wrapping rather than truncated
// — a partially shown id is useless for the thing an id is for. select-all makes
// it a one-click selection to copy manually.
function ProjectIdRow({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-[#C9A24D]">
        <Hash className="size-4" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <dt className="text-[12px] text-white/50">Project ID</dt>
        <dd className="mt-1 break-all font-mono text-[12.5px] font-semibold text-white/90 select-all">
          {value}
        </dd>
      </span>
    </div>
  );
}

// Progress rail with the status bubble pinned above the fill's leading edge.
function ProgressMeter({ percent }: { percent: number }) {
  const pct = Math.min(100, Math.max(0, percent));
  return (
    <div className="min-w-0 flex-1">
      <span className="block h-2 overflow-hidden rounded-full bg-white/[0.09]">
        <span className="block h-full rounded-full bg-[#FACC15]" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

// No rules between rows — the zebra stripe alone separates them. It sits on the
// cells: border-separate won't paint a background set on <tr>.
// min-height floor so filtering can't shrink the section; the box still grows
// if rows are taller, so nothing is clipped.
const ROW_H = 62;
const HEAD_H = 46;
function tableHeight(rowCount: number): number {
  return HEAD_H + Math.max(rowCount, 3) * ROW_H;
}

function rowCell(i: number) {
  return `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.025]" : ""}`;
}

function PersonActions({
  name, canEdit, onEdit, onRemove,
}: {
  name: string;
  canEdit: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <span className="flex items-center justify-center gap-0.5">
      <button type="button" aria-label={`View ${name}`} title="View" className="p-1 transition-colors hover:opacity-75 cursor-pointer">
        <EyeGlyph />
      </button>
      {/* Kept in place rather than hidden so the action columns stay aligned. */}
      <button
        type="button"
        onClick={onEdit}
        disabled={!canEdit}
        aria-label={`Edit ${name}`}
        title={canEdit ? "Change role" : "This role can't be changed"}
        className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] disabled:cursor-not-allowed disabled:text-white/20 disabled:hover:text-white/20 cursor-pointer"
      >
        <PencilGlyph />
      </button>
      <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} title="Remove" className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer">
        <TrashGlyph />
      </button>
    </span>
  );
}

function EyeGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4 text-purple-500">
      <path d="M1.5 10S4.7 4.6 10 4.6 18.5 10 18.5 10 15.3 15.4 10 15.4 1.5 10 1.5 10Z" />
      <circle cx="10" cy="10" r="2.6" />
    </svg>
  );
}
function PencilGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M13.5 3.2a1.9 1.9 0 0 1 2.7 2.7L7.4 14.7l-3.6.9.9-3.6 8.8-8.8Z" />
    </svg>
  );
}
function TrashGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M2.8 5h14.4M7.5 5V3.4h5V5M4.6 5l.9 11.1a1.4 1.4 0 0 0 1.4 1.3h6.2a1.4 1.4 0 0 0 1.4-1.3L15.4 5" />
    </svg>
  );
}

function Wallet2() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-[#C9A24D]">
      <path d="M2.8 6.2h12.6a1.8 1.8 0 0 1 1.8 1.8v6.4a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8V6.2Z" />
      <path d="M2.8 6.2 13.2 3.5v2.7" />
      <circle cx="13.8" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
function Rupee() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-[#C9A24D]">
      <path d="M6.5 3.8h7M6.5 7.2h7M11.3 16.2 6.5 11.2h2.1a3.7 3.7 0 0 0 0-7.4" />
    </svg>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}


// Memoised so a keystroke in the search re-renders only these rows, leaving the
// section header untouched.
const PeopleTable = memo(function PeopleTable({
  loading, error, onRetry, people, visiblePeople, onEdit, onRemove,
}: {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  people: PersonRow[];
  visiblePeople: PersonRow[];
  onEdit: (person: PersonRow) => void;
  onRemove: (person: PersonRow) => void;
}) {
  return (
    <div
      className="no-scrollbar overflow-x-auto px-4 pb-4"
      style={{ minHeight: tableHeight(people.length) }}
    >
      <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-0 text-left">
        <colgroup>
          <col className="w-[22%]" />
          <col className="w-[20%]" />
          <col className="w-[30%]" />
          <col className="w-[18%]" />
          <col className="w-[10%]" />
        </colgroup>
        <thead>
          <tr className="text-[12px] font-semibold text-[#C9A24D]">
            <Th className="rounded-l-xl pl-5">Role name</Th>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Phone number</Th>
            <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className="py-12 text-center text-[13px] text-white/45">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" /> Loading team…
                </span>
              </td>
            </tr>
          ) : error ? (
            <tr>
              <td colSpan={5} className="py-12 text-center text-[13px]">
                <span className="text-[#F87171]">{error}</span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="ml-3 font-semibold text-[#C9A24D] underline-offset-2 hover:underline cursor-pointer"
                >
                  Retry
                </button>
              </td>
            </tr>
          ) : visiblePeople.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-12 text-center text-[13px] text-white/45">
                {/* Distinguish "search found nothing" from "no members yet". */}
                {people.length === 0
                  ? "No team members assigned to this project yet."
                  : "No people match your search."}
              </td>
            </tr>
          ) : (
            visiblePeople.map((person, i) => {
              const cell = rowCell(i);
              // userId is unique per project assignment, so it keys the rows.
              return (
                <tr key={person.userId} className="group text-[12.5px]">
                  <Td className={`${cell} pl-5 font-medium text-white`}>
                    <span className="block truncate" title={person.role}>{person.role}</span>
                  </Td>
                  <Td className={`${cell} text-white/85`}>
                    <span className="block truncate" title={person.name}>{person.name}</span>
                  </Td>
                  <Td className={`${cell} text-white/70`}>
                    <span className="block truncate" title={person.email}>{person.email}</span>
                  </Td>
                  <Td className={`${cell} text-white/85`}>
                    <span className="block truncate" title={person.phone}>{person.phone}</span>
                  </Td>
                  <Td className={`${cell} pr-5`}>
                    <PersonActions
                      name={person.name}
                      // PATCH takes only the six assignable ids, so a role
                      // outside them (the client/homeowner) can't be changed.
                      canEdit={isAssignableRole(person.roleId)}
                      onEdit={() => onEdit(person)}
                      onRemove={() => onRemove(person)}
                    />
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
});

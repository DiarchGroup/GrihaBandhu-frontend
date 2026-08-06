"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search, RotateCcw, Loader2, X, ChevronLeft, ChevronRight, Pencil, Trash2,
  Search, RotateCcw, Loader2, X, ChevronLeft, ChevronRight, Pencil, Trash2,
} from "lucide-react";
import {
  addProjectMember, deleteUser, fetchOrgMembers, fetchProjectMembers, fetchProjects,
  invalidateUserCache, updateUser,
} from "@/lib/projects";
import { PROJECT_MANAGER_ROLE_ID, fetchProjectRoles } from "@/lib/project-roles";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { EMPTY_ROLLUP, toTeamMember, type TeamMember, type TeamRollup } from "./team-data";
import {
  addProjectMember, deleteUser, fetchOrgMembers, fetchProjectMembers, fetchProjects,
  invalidateUserCache, updateUser,
} from "@/lib/projects";
import { PROJECT_MANAGER_ROLE_ID, fetchProjectRoles } from "@/lib/project-roles";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { EMPTY_ROLLUP, toTeamMember, type TeamMember, type TeamRollup } from "./team-data";
import AddUserModal from "./AddUserModal";
import EditMemberModal from "./EditMemberModal";
import EditMemberModal from "./EditMemberModal";

const PAGE_SIZE = 8;
const PAGE_SIZE = 8;

export default function TeamView() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  // The invite modal still assigns a project role, so it needs the project list.
  // The invite modal still assigns a project role, so it needs the project list.
  const [projectOptions, setProjectOptions] = useState<{ id: string; name: string }[]>([]);
  const [totals, setTotals] = useState<TeamRollup>(EMPTY_ROLLUP);

  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const loadTeams = useCallback(async () => {
    setLoading(true);
    // GET /organizations/me/members — the caller's organization's active
    // members. One row per person, so no per-project fan-out.
    const list = await fetchOrgMembers();
    setMembers(list.map(toTeamMember));
    setLoading(false);
  }, []);

  useEffect(() => { void loadTeams(); }, [loadTeams]);

  // Header counts + the invite modal's project list. Loaded independently of the
  // table so the per-project fan-out doesn't hold up the member rows.
  const loadTotals = useCallback(async () => {
    const [projects, roles] = await Promise.all([fetchProjects(), fetchProjectRoles()]);
    setProjectOptions(projects.map((p) => ({ id: p.id, name: p.name })));

    // Teams and managers need each project's assignments. A project whose
    // members can't be read counts as no team rather than failing the row.
    const perProject = await Promise.all(
      projects.map(async (p) => {
        try {
          return await fetchProjectMembers(p.id);
        } catch {
          return [];
        }
      })
    );

    const managers = new Set<string>();
    let teams = 0;
    for (const rows of perProject) {
      if (rows.length > 0) teams += 1;
      for (const r of rows) {
        if (r.roleId === PROJECT_MANAGER_ROLE_ID) managers.add(r.userId);
      }
    }

    setTotals({
      projects: projects.length,
      teams,
      // Distinct people, so someone managing two projects counts once.
      managers: managers.size,
      roles: roles.length,
    });
  const [totals, setTotals] = useState<TeamRollup>(EMPTY_ROLLUP);

  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const loadTeams = useCallback(async () => {
    setLoading(true);
    // GET /organizations/me/members — the caller's organization's active
    // members. One row per person, so no per-project fan-out.
    const list = await fetchOrgMembers();
    setMembers(list.map(toTeamMember));
    setLoading(false);
  }, []);

  useEffect(() => { void loadTeams(); }, [loadTeams]);

  // Header counts + the invite modal's project list. Loaded independently of the
  // table so the per-project fan-out doesn't hold up the member rows.
  const loadTotals = useCallback(async () => {
    const [projects, roles] = await Promise.all([fetchProjects(), fetchProjectRoles()]);
    setProjectOptions(projects.map((p) => ({ id: p.id, name: p.name })));

    // Teams and managers need each project's assignments. A project whose
    // members can't be read counts as no team rather than failing the row.
    const perProject = await Promise.all(
      projects.map(async (p) => {
        try {
          return await fetchProjectMembers(p.id);
        } catch {
          return [];
        }
      })
    );

    const managers = new Set<string>();
    let teams = 0;
    for (const rows of perProject) {
      if (rows.length > 0) teams += 1;
      for (const r of rows) {
        if (r.roleId === PROJECT_MANAGER_ROLE_ID) managers.add(r.userId);
      }
    }

    setTotals({
      projects: projects.length,
      teams,
      // Distinct people, so someone managing two projects counts once.
      managers: managers.size,
      roles: roles.length,
    });
  }, []);

  useEffect(() => { void loadTotals(); }, [loadTotals]);

  useEffect(() => { void loadTotals(); }, [loadTotals]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    // id stays searchable even though it's no longer a column — it's how a
    // member is identified in API calls and logs.
    return members.filter((m) =>
      [m.name, m.role, m.email, m.phone, m.id].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [members, query]);
    if (!q) return members;
    // id stays searchable even though it's no longer a column — it's how a
    // member is identified in API calls and logs.
    return members.filter((m) =>
      [m.name, m.role, m.email, m.phone, m.id].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [members, query]);


  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const resetAll = () => { setQuery(""); setPage(1); };

  async function confirmRemove() {
    if (!removing || removeBusy) return;
    setRemoveBusy(true);
    setRemoveError(null);
    try {
      await deleteUser(removing.id);
      setRemoving(null);
      await loadTeams();
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Couldn't remove this member.");
    } finally {
      setRemoveBusy(false);
    }
  }
  const resetAll = () => { setQuery(""); setPage(1); };

  async function confirmRemove() {
    if (!removing || removeBusy) return;
    setRemoveBusy(true);
    setRemoveError(null);
    try {
      await deleteUser(removing.id);
      setRemoving(null);
      await loadTeams();
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Couldn't remove this member.");
    } finally {
      setRemoveBusy(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Teams
        </h1>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="h-11 shrink-0 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_20px_rgba(200,149,60,0.35)] transition-all hover:brightness-110 cursor-pointer"
        >
          + Add new user
        </button>
      </div>

      {/* Backend-derived counts, independent of the table's search filter:
          projects from GET /projects, teams/managers from each project's
          assignments, roles from GET /roles. */}
      {/* Backend-derived counts, independent of the table's search filter:
          projects from GET /projects, teams/managers from each project's
          assignments, roles from GET /roles. */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total projects" value={String(totals.projects)} sub="Across all projects" image="/admin/team-folder-documents.webp" />
        <StatCard label="Total teams" value={String(totals.teams)} sub="Projects with members" image="/admin/team-notebook.webp" />
        {/* These two read larger than the others at equal height, so they get
            a smaller cap. */}
        <StatCard label="Number of managers" value={String(totals.managers)} sub="Assigned across projects" image="/admin/team-member-card.webp" imageClass="max-h-[68px]" />
        <StatCard label="Total roles" value={String(totals.roles)} sub="Assignable project roles" image="/admin/team-avatar-tile.webp" imageClass="max-h-[68px]" />
      </div>

      {/* Filter bar — same gold capsule as the projects/payments pages. The role
          filter is gone: rows are people now, and carry no project role. */}
      {/* Filter bar — same gold capsule as the projects/payments pages. The role
          filter is gone: rows are people now, and carry no project role. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search"
            className="h-11 w-full rounded-full bg-[#161514] pl-11 pr-10 text-[12.5px] text-white outline-none transition-colors placeholder:text-white/40 focus:bg-[#1B1A19]"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={resetAll}
          disabled={!query}
          disabled={!query}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Organization members</h2>
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Organization members</h2>
        </header>

        {/* Height follows the data, capped so long lists scroll internally. */}
        <div className="no-scrollbar max-h-[420px] overflow-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Name</Th>
                <Th className="rounded-l-xl pl-5">Name</Th>
                <Th>Role</Th>
                <Th>Email</Th>
                <Th>Phone number</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading members…</span>
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading members…</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  {query
                    ? "No members match your search."
                    : "No members found in your organization."}
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  {query
                    ? "No members match your search."
                    : "No members found in your organization."}
                </td></tr>
              ) : (
                pageRows.map((m, i) => (
                  <MemberRow
                    key={m.id}
                    m={m}
                    index={i}
                    onEdit={() => setEditing(m)}
                    onRemove={() => { setRemoveError(null); setRemoving(m); }}
                    onEdit={() => setEditing(m)}
                    onRemove={() => { setRemoveError(null); setRemoving(m); }}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <PagerButton disabled={page <= 1} onClick={() => setPage((n) => n - 1)} aria-label="Previous page">
          <ChevronLeft className="size-5" />
        </PagerButton>
        {pageNumbers(page, pageCount).map((n, i) =>
          n === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-[14px] font-semibold text-white/45">…</span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n as number)}
              aria-current={n === page ? "page" : undefined}
              className={`grid size-10 place-items-center rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
                n === page ? "bg-white/[0.09] text-white" : "text-white/70 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              {n}
            </button>
          ),
        )}
        <PagerButton disabled={page >= pageCount} onClick={() => setPage((n) => n + 1)} aria-label="Next page">
          <ChevronRight className="size-5" />
        </PagerButton>
      </div>

      <AddUserModal
        open={addOpen}
        projects={projectOptions}
        onClose={() => setAddOpen(false)}
        onSubmit={async (u) => {
          // Throwing keeps the modal open and surfaces the message inline.
          await addProjectMember(u.projectId, { userId: u.userId, roleId: u.roleId });
          // The invitee may be new to the directory — refetch it, or their row
          // would show the raw userId until the cache expires.
          invalidateUserCache();
          await loadTeams();
        onSubmit={async (u) => {
          // Throwing keeps the modal open and surfaces the message inline.
          await addProjectMember(u.projectId, { userId: u.userId, roleId: u.roleId });
          // The invitee may be new to the directory — refetch it, or their row
          // would show the raw userId until the cache expires.
          invalidateUserCache();
          await loadTeams();
          setPage(1);
        }}
      />

      <EditMemberModal
        open={editing !== null}
        member={editing}
        onClose={() => setEditing(null)}
        onSubmit={async ({ name, email }) => {
          if (!editing) return;
          // Throwing keeps the modal open and surfaces the message inline.
          await updateUser(editing.id, { name, email });
          await loadTeams();
        }}
      />

      {removing && (
        <ConfirmDeleteModal
          eyebrow="Remove member"
          title="Remove this member?"
          confirmLabel="Remove"
          body={
            <>
              <span className="font-medium text-white/85">{removing.name}</span> will be deleted
              and lose access to every project in this organization. This can&apos;t be undone.
            </>
          }
          error={removeError}
          busy={removeBusy}
          onCancel={() => setRemoving(null)}
          onConfirm={() => void confirmRemove()}
        />
      )}

      <EditMemberModal
        open={editing !== null}
        member={editing}
        onClose={() => setEditing(null)}
        onSubmit={async ({ name, email }) => {
          if (!editing) return;
          // Throwing keeps the modal open and surfaces the message inline.
          await updateUser(editing.id, { name, email });
          await loadTeams();
        }}
      />

      {removing && (
        <ConfirmDeleteModal
          eyebrow="Remove member"
          title="Remove this member?"
          confirmLabel="Remove"
          body={
            <>
              <span className="font-medium text-white/85">{removing.name}</span> will be deleted
              and lose access to every project in this organization. This can&apos;t be undone.
            </>
          }
          error={removeError}
          busy={removeBusy}
          onCancel={() => setRemoving(null)}
          onConfirm={() => void confirmRemove()}
        />
      )}
    </div>
  );
}

/* ---------- Table row ---------- */

// Edit maps to PATCH /users/:id and Remove to DELETE /users/:id. There's no
// per-member detail page to view, so no eye icon.
function MemberRow({
  m, index, onEdit, onRemove,
}: {
  m: TeamMember;
  index: number;
  onEdit: () => void;
  onRemove: () => void;
}) {
// Edit maps to PATCH /users/:id and Remove to DELETE /users/:id. There's no
// per-member detail page to view, so no eye icon.
function MemberRow({
  m, index, onEdit, onRemove,
}: {
  m: TeamMember;
  index: number;
  onEdit: () => void;
  onRemove: () => void;
}) {
  // Zebra stripe on cells: border-separate won't paint a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        <span className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/[0.06] text-[10.5px] font-bold text-[#C9A24D]">
            {initials(m.name)}
        <span className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/[0.06] text-[10.5px] font-bold text-[#C9A24D]">
            {initials(m.name)}
          </span>
          <span className="font-medium text-white">{m.name}</span>
          <span className="font-medium text-white">{m.name}</span>
        </span>
      </Td>
      <Td className={`${cell} whitespace-nowrap text-white/70`}>{m.role}</Td>
      <Td className={`${cell} max-w-[240px] truncate text-white/70`}>{m.email}</Td>
      <Td className={`${cell} whitespace-nowrap text-white/70`}>{m.role}</Td>
      <Td className={`${cell} max-w-[240px] truncate text-white/70`}>{m.email}</Td>
      <Td className={`${cell} whitespace-nowrap text-white/85`}>{m.phone}</Td>
      <Td className={`${cell} pr-5`}>
        <span className="flex items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${m.name}`}
            title="Edit member"
            onClick={onEdit}
            aria-label={`Edit ${m.name}`}
            title="Edit member"
            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${m.name}`}
            title="Remove member"
            onClick={onRemove}
            aria-label={`Remove ${m.name}`}
            title="Remove member"
            className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer"
          >
            <Trash2 className="size-4" />
          </button>
        </span>
      </Td>
    </tr>
  );
}

// Up to two letters from the display name; falls back to "?" for an id-only row.
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.slice(0, 2).map((p) => p[0]).join("");
  return /^[a-z]/i.test(letters) ? letters.toUpperCase() : "?";
}

// Up to two letters from the display name; falls back to "?" for an id-only row.
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.slice(0, 2).map((p) => p[0]).join("");
  return /^[a-z]/i.test(letters) ? letters.toUpperCase() : "?";
}

/* ---------- Stat card ---------- */

function StatCard({ label, value, sub, image, imageClass = "max-h-[88px]" }: {
  label: string; value: string; sub: string; image: string; imageClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-4 py-4">
      <div className="min-w-0">
        <p className="text-[12px] text-white/60">{label}</p>
        <p className="mt-1.5 font-[Canela,serif] text-[26px] font-bold leading-none text-white! tabular-nums">{value}</p>
        <p className="mt-2 text-[11px] text-white/40">{sub}</p>
      </div>
      <img
        src={image}
        alt=""
        aria-hidden
        className={`pointer-events-none w-auto shrink-0 select-none object-contain ${imageClass}`}
      />
    </div>
  );
}

/* ---------- Table + pager primitives ---------- */

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-white/[0.09] bg-[#191817] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
    >
      {children}
    </button>
  );
}

// Windowed page list with ellipses, e.g. [1, 2, 3, …, 32].
function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const start = Math.min(Math.max(1, page - 1), pageCount - 3);
  for (let n = start; n < start + 3; n++) out.push(n);
  if (start + 3 < pageCount) out.push("…");
  out.push(pageCount);
  return out;
}

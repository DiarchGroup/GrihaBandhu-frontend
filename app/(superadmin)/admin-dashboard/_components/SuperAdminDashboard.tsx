"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2, Folder, Layers, Users, Loader2, Search, RotateCcw,
  MoreVertical, ChevronLeft, ChevronRight,
  Pencil, Trash2, Check, ChevronDown, LayoutGrid, Timer, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { deleteProject, fetchMyOrganization, fetchOrganizations, fetchOrgMembers, fetchProjects, fetchProjectsForOrg, type Organization, type Project } from "@/lib/projects";
import { useScope } from "@/lib/scope";
import { useProjectStatuses } from "@/lib/project-status-store";
import AddProjectModal from "../../admin-projects/_components/AddProjectModal";

const PAGE_SIZE = 6;




// Art for the four metric cards: one identical box, identically placed, so the
// row reads as one set.
//
// The four sources have different aspect ratios (0.80, 0.87, 1.06, 1.39), which
// is what made them look mis-sized before. `object-contain` keeps every image
// whole — `object-cover` would crop 28% off the width of the widest one — and
// `object-bottom` sits them all on the same baseline, so the box is identical and
// nothing floats at its own height. The box is slightly wider than tall, close to
// the mean ratio, to keep the letterboxing even.
const METRIC_ART =
  "pointer-events-none select-none h-20 w-[92px] object-contain object-bottom absolute bottom-0 right-3 " +
  "opacity-95 transition-transform group-hover:scale-105";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function SuperAdminDashboard({
  adminName,
  myOrgId,
  orgName,
  showOrgSelector = false,
  isSuperAdmin = false,
}: {
  adminName: string;
  myOrgId?: string | null;
  orgName?: string;
  showOrgSelector?: boolean;
  // Platform superadmin: org card shows the org count, and the org selector is
  // shown so projects can be scoped to any organization.
  isSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const { selectedOrg, setSelectedOrg } = useScope();
  // Depend on the id string, not the object — useScope() rebuilds selectedOrg
  // from the URL each render, so using the object as an effect dep would loop.
  // Org-admin defaults to their own org. Superadmin defaults to "All
  // Organizations" (null → fan-out across every org); a dropdown pick overrides.
  const scopedOrgId = selectedOrg?.id ?? (isSuperAdmin ? null : myOrgId ?? null);

  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  // Org-admin's own org name, from GET /api/v1/organizations/me.
  const [myOrgName, setMyOrgName] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  // Org member count for the Team Members card — the same list the Teams page
  // tabulates, so the two never disagree.
  const [teamMembers, setTeamMembers] = useState(0);
  const [loadingMembers, setLoadingMembers] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchOrgMembers()
      .then((list) => { if (active) setTeamMembers(list.length); })
      .finally(() => { if (active) setLoadingMembers(false); });
    return () => { active = false; };
  }, []);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // Statuses set in the Projects UI (frontend-only shared store).
  const statusOverrides = useProjectStatuses();
  const [editProject, setEditProject] = useState<Project | null>(null);

  const handleSelectOrg = useCallback(
    (orgId: string | null) => {
      setSelectedOrg(orgId ? organizations?.find((o) => o.id === orgId) ?? null : null);
    },
    [organizations, setSelectedOrg],
  );

  useEffect(() => {
    let active = true;
    if (isSuperAdmin) {
      // Superadmin needs the full list for the org count + selector.
      fetchOrganizations().then((orgs) => active && setOrganizations(orgs));
    } else {
      // Org-admin only needs its own org name.
      fetchMyOrganization().then((org) => active && setMyOrgName(org?.label ?? null));
    }
    return () => { active = false; };
  }, [isSuperAdmin]);

  // Org-admins load via GET /projects (org-scoped, any member). Superadmin uses
  // the platform-only per-org endpoint: a picked org, or fan-out for "all".
  const fetchScopedProjects = useCallback(async (): Promise<Project[]> => {
    if (!isSuperAdmin) return fetchProjects();
    if (scopedOrgId) return fetchProjectsForOrg(scopedOrgId);
    return fetchProjects();
  }, [isSuperAdmin, scopedOrgId]);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    const list = await fetchScopedProjects();
    setProjects(list);
    setLoading(false);
  }, [fetchScopedProjects]);

  useEffect(() => {
    let active = true;
    setPage(1);
    (async () => {
      setLoading(true);
      const list = await fetchScopedProjects();
      if (active) { setProjects(list); setLoading(false); }
    })();
    return () => { active = false; };
  }, [fetchScopedProjects]);

  // Overlay statuses set in the Projects UI (frontend-only shared store).
  const withStatus = useMemo(
    () => projects.map((p) => (statusOverrides[p.id] ? { ...p, status: statusOverrides[p.id] } : p)),
    [projects, statusOverrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return withStatus;
    return withStatus.filter((p) =>
      [p.name, p.customerName, p.location].some((v) => v?.toLowerCase().includes(q))
    );
  }, [withStatus, query]);

  const totalProjects = projects.length;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // Org-admin's org name comes from GET /api/v1/organizations/me (myOrgName).
  // The SSR-passed orgName is only a fallback shown while that call is loading.
  const resolvedOrgName = myOrgName ?? orgName;

  const scopeLabel = selectedOrg ? selectedOrg.label : resolvedOrgName || "All Organizations";

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="flex flex-1 flex-col gap-6 ">
      {/* Top Page Header Row */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tight !text-white">
          Dashboard
        </h1>
        <Button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] hover:brightness-110 text-white font-bold text-sm sm:text-base px-6 py-3 rounded-full cursor-pointer transition-all shadow-[0_4px_20px_rgba(200,149,60,0.35)] border border-[#F5C77E]/40"
        >
          + Add new project
        </Button>
      </div>

      {/* Hero Dark Container */}
      <div className="rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-6 sm:p-8 flex flex-col gap-6 shadow-[0_0_40px_rgba(201,146,59,0.22)] relative overflow-hidden">
        {/* Luminous warm golden ambient shade glow along top inner rim */}
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-[#C9A24D]/15 blur-3xl pointer-events-none rounded-full" />

        {/* Top Greeting */}
        <div className="relative z-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-white font-serif font-bold">{getGreeting()}, </span>
            <span className="text-[#E5C158] font-serif font-bold">
              {adminName}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 font-medium">
            Overview across your all organization projects
          </p>
        </div>

        {/* Metric Cards 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          {/* Card 1: Organization */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Organization</span>
            <div className="flex items-end justify-between relative z-10">
              {/* Capped at two lines: the shorter card would clip a long name
                  mid-glyph, and an ellipsis reads better than a cut-off word. */}
              <span
                className="font-serif font-bold text-xl sm:text-2xl text-white max-w-[140px] leading-snug line-clamp-2 break-words"
                title={resolvedOrgName || "GrihaBandhu"}
              >
                {resolvedOrgName || "GrihaBandhu"}
              </span>
              <img
                src="/admin/dash-organization.webp"
                alt=""
                aria-hidden
                // Nudged down past the shared baseline: this art carries more
                // empty space below the subject than the other three.
                className={`${METRIC_ART} translate-y-2`}
              />
            </div>
          </div>

          {/* Card 2: Projects Created */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Projects Created</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {loading ? "—" : String(totalProjects)}
              </span>
              <img
                src="/admin/dash-projects-created.webp"
                alt=""
                aria-hidden
                // Larger than the shared box: this art reads smaller than the
                // others at the same height. Both dimensions are raised, since
                // object-contain fits inside whichever binds first. translate-y
                // is capped at 8px — the card clips below that (96px art in a
                // 104px card, and the card is overflow-hidden).
                className={`${METRIC_ART} h-24! w-[110px]! translate-y-2`}
              />
            </div>
          </div>

          {/* Card 3: In Progress */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">In Progress</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {loading ? "—" : String(projects.filter((p) => (p.status ?? "").toLowerCase().includes("progress")).length)}
              </span>
              <img
                src="/admin/dash-in-progress.webp"
                alt=""
                aria-hidden
                className={METRIC_ART}
              />
            </div>
          </div>

          {/* Card 4: Team Members */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Team Members</span>
            <div className="flex items-end justify-between relative z-10">
              {/* Same source as the Teams page table: GET /organizations/me/members. */}
              <div className="min-w-0">
                <span className="block text-3xl font-extrabold leading-none text-[#E5C158]">
                  {loadingMembers ? "—" : String(teamMembers)}
                </span>
                {/* leading-none above + no top margin: this card stacks three
                    text rows where the others stack two. */}
                <span className="block text-[11px] font-medium text-zinc-500">
                  In your organization
                </span>
              </div>
              <img
                src="/admin/dash-team-members.webp"
                alt=""
                aria-hidden
                className={METRIC_ART}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Section: Top Projects */}
      <section className="flex flex-col rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-5 sm:p-7 shadow-[0_0_40px_rgba(201,146,59,0.22)] gap-6 relative overflow-hidden">
        {/* Luminous warm golden ambient shade glow along top inner rim */}
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold !text-white">
            Top Projects
          </h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {(showOrgSelector || isSuperAdmin) && (
              <ScopeDropdown
                icon={<Building2 className="size-4 text-[#E5C158]" strokeWidth={1.75} />}
                allLabel="All Organizations" emptyLabel="No organizations"
                loading={organizations === null}
                options={(organizations ?? []).map((o) => ({ id: o.id, label: o.label }))}
                selectedId={scopedOrgId} onSelect={handleSelectOrg}
              />
            )}
            <div className="relative flex-1 sm:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search projects by name, properties"
                className="h-10 w-full rounded-full border border-[#2B2B2E] bg-[#161618] pl-10 pr-4 text-xs text-white placeholder:text-zinc-500 outline-none shadow-sm transition-all focus:border-[#D4A345]"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={() => { setQuery(""); setPage(1); }}
              title="Clear search"
              aria-label="Clear search"
              className="size-10 p-0 rounded-full bg-[#161618] hover:bg-[#252528] border border-[#3E1F1F] grid place-items-center cursor-pointer transition-colors shrink-0"
            >
              <svg className="size-4 fill-[#FF3B30] text-[#FF3B30]" viewBox="0 0 24 24">
                <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
              </svg>
            </Button>
          </div>
        </header>

        {/* Height follows the rows — no vertical scroll, so a full page is always
            visible. overflow-x only: the table has a 950px floor and still needs
            to scroll sideways on a narrow viewport. */}
        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[950px] text-left border-separate border-spacing-y-2">
            <thead>
              {/* Sticky cells (not the row) so the labels stay put while the page
                  itself scrolls. */}
              <tr className="bg-[#202023] text-[#C9A24D] text-xs sm:text-sm font-semibold rounded-2xl">
                <th className="sticky top-0 z-10 bg-[#202023] py-4 pl-6 rounded-l-2xl font-semibold">Project</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Customer name</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Location</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Progress</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Total Budget</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Amount Paid</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Status</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 text-center rounded-r-2xl font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr><td colSpan={8} className="py-14 text-center text-sm text-zinc-400">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin text-[#D4A345]" /> Loading projects…</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={8} className="py-14 text-center text-sm text-zinc-400">
                  {query ? "No projects match your search." : "No projects found."}
                </td></tr>
              ) : (
                pageRows.map((p, idx) => (
                  <Row
                    key={p.id}
                    p={p}
                    rowIndex={idx}
                    onOpen={() => router.push(`/admin-projects/${encodeURIComponent(p.id)}`)}
                    onEdit={() => setEditProject(p)}
                    onDeleted={loadProjects}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pager sits outside the card, so the bordered panel ends with the table. */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-[12px] text-zinc-400">
          {filtered.length === 0
            ? "No projects"
            : `Showing ${pageStart + 1} to ${Math.min(pageStart + PAGE_SIZE, filtered.length)} of ${filtered.length} projects`}
        </p>
        <div className="flex items-center gap-2">
          <PagerButton disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </PagerButton>
          {pageNumbers(page, pageCount).map((n, i) =>
            n === "…" ? (
              <span key={`gap-${i}`} className="px-0.5 text-[13px] font-semibold text-zinc-500">…</span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n as number)}
                aria-current={n === page ? "page" : undefined}
                // Same dark disc as the arrow buttons; the active page is marked
                // by white text rather than an inverted fill.
                className={`grid size-9 shrink-0 place-items-center rounded-full bg-[#1A1A1D] text-[13px] font-semibold transition-colors cursor-pointer ${
                  n === page
                    ? "text-white"
                    : "text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                {n}
              </button>
            ),
          )}
          <PagerButton disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
            <ChevronRight className="size-4" />
          </PagerButton>
        </div>
      </div>

      <AddProjectModal
        open={!!editProject || isCreateOpen}
        onClose={() => { setEditProject(null); setIsCreateOpen(false); }}
        editProject={editProject}
        onSaved={loadProjects}
      />
    </div>
  );
}

function Row({ p, rowIndex = 0, onOpen, onEdit, onDeleted }: { p: Project; rowIndex?: number; onOpen?: () => void; onEdit: () => void; onDeleted: () => void }) {
  // progress_percent as GET /projects sends it. Absent means unknown, so the
  // cell shows a dash rather than a made-up figure.
  const progressVal = p.progressPercent;
  const hasProgress = progressVal !== undefined;
  const progressColor = !hasProgress ? "bg-zinc-700"
    : progressVal >= 80 ? "bg-[#16A34A]" : progressVal >= 50 ? "bg-[#EA580C]" : "bg-[#DC2626]";
  const progressTextColor = !hasProgress ? "text-zinc-500"
    : progressVal >= 80 ? "text-[#16A34A]" : progressVal >= 50 ? "text-[#EA580C]" : "text-[#DC2626]";

  // Anywhere in the row opens the project, but the action buttons have to keep
  // their own clicks — closest() lets their handlers run instead of navigating
  // out from under them. The name stays a real <a> so middle-click and
  // open-in-new-tab still work.
  const openRow = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (!onOpen) return;
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    // Text selection shouldn't count as a click.
    if (window.getSelection()?.toString()) return;
    onOpen();
  };

  return (
    <tr
      className={`text-xs sm:text-sm odd:bg-[#121214] even:bg-[#171719] hover:bg-zinc-800/30 transition-colors border-b border-zinc-800/40 ${onOpen ? "cursor-pointer" : ""}`}
      onClick={openRow}
      title={onOpen ? `Open ${p.name}` : undefined}
    >
      <Td className="pl-6 py-4">
        {/* A real link, not an onClick: middle-click and open-in-new-tab work. */}
        <Link
          href={`/admin-projects/${encodeURIComponent(p.id)}`}
          className="font-bold text-white! underline-offset-2 hover:underline"
        >
          {p.name}
        </Link>
      </Td>
      <Td className="font-medium text-zinc-200 py-4">{p.customerName ?? "Yash pathak"}</Td>
      {/* Capped and clipped: a full street address would otherwise stretch the
          column past every other one. title= shows it whole on hover. */}
      <Td className="text-zinc-200 py-4">
        <span
          className="block max-w-[180px] truncate"
          title={p.location ?? "Bihar, Patna"}
        >
          {p.location ?? "Bihar, Patna"}
        </span>
      </Td>
      <Td className="py-4">
        <div className="flex items-center gap-2.5">
          <div className="w-24 h-1.5 rounded-full bg-zinc-800 overflow-hidden shrink-0">
            <div
              className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
              style={{ width: hasProgress ? `${Math.min(100, Math.max(0, progressVal))}%` : "0%" }}
            />
          </div>
          <span className={`text-xs font-bold tabular-nums ${progressTextColor}`}>
            {hasProgress ? `${Math.round(progressVal)}%` : "—"}
          </span>
        </div>
      </Td>
      <Td className="text-white font-extrabold py-4">
        {p.totalBudgetInr === undefined ? "—" : formatInr(p.totalBudgetInr)}
      </Td>
      <Td className="text-white font-extrabold py-4">
        {p.amountPaidInr === undefined ? "—" : formatInr(p.amountPaidInr)}
      </Td>
      <Td className="py-4"><StatusPill status={p.status} index={rowIndex} /></Td>
      <Td className="px-4 text-center py-4">
        <RowActions p={p} onOpen={onOpen} onEdit={onEdit} onDeleted={onDeleted} />
      </Td>
    </tr>
  );
}

function RowActions({ p, onOpen, onEdit, onDeleted }: { p: Project; onOpen?: () => void; onEdit: () => void; onDeleted: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDelete() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteProject(p.id);
      setDeleting(false);
      setConfirmDelete(false);
      onDeleted();
    } catch (err) {
      setDeleting(false);
      setError(err instanceof Error ? err.message : "Couldn't delete this project. Please try again.");
    }
  }

  return (
    <div className="flex items-center justify-center gap-2 shrink-0">
      {onOpen && (
        <button
          type="button"
          onClick={onOpen}
          title="View project"
          aria-label="View project"
          className="p-1 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
        >
          <Eye className="size-4" />
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        title="Edit project"
        aria-label="Edit project"
        className="p-1 text-[#22C55E] hover:text-[#4ADE80] transition-colors cursor-pointer"
      >
        <Pencil className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        title="Delete project"
        aria-label="Delete project"
        className="p-1 text-[#EF4444] hover:text-[#F87171] transition-colors cursor-pointer"
      >
        <Trash2 className="size-4" />
      </button>

      {confirmDelete && (
        <ConfirmDeleteModal
          eyebrow="Delete project"
          body={<><span className="font-medium text-white/85">{p.name}</span> will be permanently deleted. This can&apos;t be undone.</>}
          error={error}
          busy={deleting}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={doDelete}
        />
      )}
    </div>
  );
}

function ActivityRow({ text, time }: { text: React.ReactNode; time: string }) {
  return (
    <li className="flex items-start gap-3 px-5 py-3">
      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#2B5D97]" />
      <p className="flex-1 text-[13px] text-[#374151] leading-relaxed">{text}</p>
      <span className="shrink-0 text-[12px] text-[#9CA3AF] whitespace-nowrap pl-3">{time}</span>
    </li>
  );
}

function useDismiss(on: boolean, ref: React.RefObject<HTMLElement | null>, set: (v: false) => void) {
  useEffect(() => {
    if (!on) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) set(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") set(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [on, ref, set]);
}

function ScopeDropdown({
  icon, allLabel, emptyLabel, loading, options, selectedId, onSelect,
}: {
  icon: React.ReactNode; allLabel: string; emptyLabel: string; loading: boolean;
  options: { id: string; label: string }[]; selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, setOpen);

  const selected = selectedId ? options.find((o) => o.id === selectedId) : null;
  const label = selected ? selected.label : allLabel;
  const choose = (id: string | null) => { onSelect(id); setOpen(false); };

  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox" aria-expanded={open}
        className="flex items-center gap-2.5 h-10 px-3.5 rounded-xl border border-zinc-800 bg-[#18181A] text-white hover:bg-zinc-800 transition-colors cursor-pointer">
        {icon}
        <span className="text-xs font-medium text-zinc-300 whitespace-nowrap max-w-[160px] truncate">{label}</span>
        <ChevronDown className={`size-4 text-zinc-400 ml-0.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="listbox" className="absolute left-0 top-[calc(100%+6px)] w-60 max-h-[320px] overflow-y-auto rounded-xl border border-zinc-800 bg-[#18181A] shadow-[0_10px_30px_rgba(0,0,0,0.8)] p-1 z-50">
          <ScopeOption label={allLabel} selected={selectedId === null} onClick={() => choose(null)} />
          {loading ? (
            <p className="px-2.5 py-2 text-xs text-zinc-500">Loading…</p>
          ) : options.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-zinc-500">{emptyLabel}</p>
          ) : (
            options.map((o) => (
              <ScopeOption key={o.id} label={o.label} selected={o.id === selectedId} onClick={() => choose(o.id)} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ScopeOption({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" role="option" aria-selected={selected} onClick={onClick}
      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${selected ? "text-[#E5C158] font-bold bg-white/5" : "text-zinc-400 hover:bg-white/5 hover:text-white"
        }`}>
      <span className="flex-1 truncate">{label}</span>
      {selected && <Check className="size-3 text-[#E5C158] shrink-0" strokeWidth={2.5} />}
    </button>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-3 align-middle ${className}`}>{children}</td>;
}
function Dash() { return <span className="text-zinc-500">—</span>; }

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-[#18181A] px-4 py-2.5 flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-lg bg-zinc-800 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 leading-tight">{label}</p>
        <p className="text-xl font-extrabold text-white leading-tight truncate">{value}</p>
      </div>
    </div>
  );
}

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 shrink-0 place-items-center rounded-full bg-[#1A1A1D] text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
    >
      {children}
    </button>
  );
}

// Windowed page list with ellipses, e.g. [1, 2, 3, …, 8] — keeps the control
// narrow once there are more pages than fit.
function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const start = Math.min(Math.max(1, page - 1), pageCount - 3);
  for (let n = start; n < start + 3; n++) out.push(n);
  if (start + 3 < pageCount) out.push("…");
  out.push(pageCount);
  return out;
}

function StatusPill({ status, index = 0 }: { status?: string; index?: number }) {
  const fallbackStatuses = ["Completed", "In progress", "On track", "Delayed", "On hold"];
  const s = status || fallbackStatuses[index % fallbackStatuses.length];
  const key = s.toLowerCase();

  let textColor = "text-[#F97316]"; // Default Vivid Orange for In progress

  if (key.includes("complete") || key.includes("done")) {
    textColor = "text-[#22C55E]"; // 1. Completed -> Emerald Green
  } else if (key.includes("track") || key.includes("schedule")) {
    textColor = "text-[#06B6D4]"; // 2. On track -> Electric Cyan Blue
  } else if (key.includes("delay") || key.includes("abandon") || key.includes("cancel") || key.includes("risk")) {
    textColor = "text-[#EF4444]"; // 3. Delayed -> Bright Crimson Red
  } else if (key.includes("hold") || key.includes("pause") || key.includes("pending")) {
    textColor = "text-[#A855F7]"; // 4. On hold -> Amethyst Purple
  } else if (key.includes("progress") || key.includes("active") || key.includes("ongoing")) {
    textColor = "text-[#F97316]"; // 5. In progress -> Vivid Warm Orange
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-normal whitespace-nowrap ${textColor}`}>
      <span className="text-[10px]">•</span>
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}

function formatInr(n?: number) {
  if (n === undefined) return <Dash />;
  return `₹${n.toLocaleString("en-IN")}`;
}
function formatDate(iso?: string) {
  if (!iso) return "21-NOV-2026";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}
function daysLeftColor(days?: number) {
  if (days === undefined) return "text-[#9CA3AF]";
  if (days <= 30) return "text-[#DC2626] font-semibold";
  if (days <= 90) return "text-[#D97706] font-semibold";
  return "text-[#059669] font-semibold";
}

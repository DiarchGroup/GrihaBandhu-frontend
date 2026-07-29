"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, Folder, Layers, Users, Loader2, Search, RotateCcw,
  MoreVertical, ChevronLeft, ChevronRight,
  Pencil, Trash2, Check, ChevronDown, LayoutGrid, Timer, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteProject, fetchMyOrganization, fetchOrganizations, fetchProjects, fetchProjectsForOrg, type Organization, type Project } from "@/lib/projects";
import { useScope } from "@/lib/scope";
import { useProjectStatuses } from "@/lib/project-status-store";
import AddProjectModal from "../../admin-projects/_components/AddProjectModal";

const PAGE_SIZE = 5;

const TEAM_MEMBERS = "-";

const RECENT_ACTIVITY: { text: React.ReactNode; time: string }[] = [
  { text: <>Vikram Iyer recorded a payment of <strong className="font-semibold text-[#111111]">₹45,00,000</strong> on Whitefield Villa Construction.</>, time: "Today, 9:40 AM" },
  { text: <>Meera Nair approved the revised BOQ for Sarjapur Duplex Renovation.</>, time: "Yesterday, 2:05 PM" },
  { text: <>Arun Kumar posted a new site update on Whitefield Villa Construction.</>, time: "12 Aug 2026" },
  { text: <>Hebbal Lakeview Apartments marked <strong className="font-semibold text-[#111111]">On Hold</strong> pending approvals.</>, time: "4 Aug 2026" },
  { text: <>Indiranagar Office Fit-out marked <strong className="font-semibold text-[#111111]">Completed</strong>.</>, time: "20 Jan 2026" },
];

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
    const orgs = await fetchOrganizations();
    const perOrg = await Promise.all(orgs.map((o) => fetchProjectsForOrg(o.id)));
    return perOrg.flat();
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
    <div className="flex flex-1 flex-col gap-6">
      {/* Hero Banner Card Container */}
      <div className="rounded-md border border-[#FDE68A]/30 bg-[#FFF8EC] p-5 sm:p-6 flex flex-col gap-5 shadow-sm">
        {/* Top Greeting & Action Button Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2937] flex items-center gap-2 font-serif">
              {getGreeting()}, {adminName} <span className="inline-block animate-bounce">👋</span>
            </h1>
            <p className="text-sm text-[#78716C] mt-1 font-normal">
              Overview across your all organization projects
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="bg-[#68269E] hover:bg-[#581C87] text-white font-semibold px-5 py-2.5 rounded-md text-sm shadow-md shadow-purple-950/20 cursor-pointer transition-all flex items-center gap-1.5 self-start sm:self-auto shrink-0 border-none"
          >
            + Add new project
          </Button>
        </div>

        {/* Metric Cards 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Organization */}
          <div className="bg-white rounded-md p-4.5 border border-[#F3F4F6] shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#6B7280]">Organization</span>
              <span className="grid size-7.5 place-items-center rounded-md bg-[#FEF3C7]/60 text-[#D97706]">
                <Building2 className="size-4 text-[#D97706]" strokeWidth={2} />
              </span>
            </div>
            <div className="flex items-end justify-between relative z-10 gap-2">
              <span className="font-serif font-bold text-lg sm:text-xl text-[#111827] leading-tight break-words" title={resolvedOrgName || "GrihaBandhu"}>
                {resolvedOrgName || "GrihaBandhu"}
              </span>
              <svg className="h-10 w-20 text-teal-800/80 shrink-0 opacity-70" viewBox="0 0 100 40" fill="currentColor">
                <rect x="5" y="18" width="12" height="22" fill="#0D9488" opacity="0.4" rx="1" />
                <rect x="20" y="10" width="16" height="30" fill="#0F766E" opacity="0.6" rx="1" />
                <rect x="40" y="3" width="22" height="37" fill="#115E59" rx="1" />
                <rect x="66" y="12" width="14" height="28" fill="#0D9488" opacity="0.5" rx="1" />
                <rect x="84" y="20" width="12" height="20" fill="#14B8A6" opacity="0.4" rx="1" />
                <rect x="45" y="7" width="4" height="4" fill="#99F6E4" />
                <rect x="53" y="7" width="4" height="4" fill="#99F6E4" />
                <rect x="45" y="14" width="4" height="4" fill="#99F6E4" />
                <rect x="53" y="14" width="4" height="4" fill="#99F6E4" />
                <rect x="45" y="21" width="4" height="4" fill="#99F6E4" />
                <rect x="53" y="21" width="4" height="4" fill="#99F6E4" />
              </svg>
            </div>
          </div>

          {/* Card 2: Projects Created */}
          <div className="bg-white rounded-md p-4.5 border border-[#F3F4F6] shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#6B7280]">Projects Created</span>
              <span className="grid size-7.5 place-items-center rounded-md bg-[#FEF3C7]/60 text-[#D97706]">
                <LayoutGrid className="size-4 text-[#D97706]" strokeWidth={2} />
              </span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-2xl sm:text-3xl font-bold text-[#16A34A]">
                {loading ? "—" : String(totalProjects)}
              </span>
              <div className="flex items-end gap-[2px] h-8 shrink-0 pb-1">
                {[35, 20, 55, 30, 75, 45, 85, 35, 65, 30, 90, 55, 40, 70, 95, 60, 40, 75, 50, 85, 30, 60, 80, 45].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-[2.5px] rounded-full bg-[#68269E]"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: In Progress */}
          <div className="bg-white rounded-md p-4.5 border border-[#F3F4F6] shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#6B7280]">In Progress</span>
              <span className="grid size-7.5 place-items-center rounded-md bg-[#FEF3C7]/60 text-[#D97706]">
                <Timer className="size-4 text-[#D97706]" strokeWidth={2} />
              </span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-2xl sm:text-3xl font-bold text-[#D97706]">
                {loading ? "—" : String(projects.filter((p) => (p.status ?? "").toLowerCase().includes("progress")).length)}
              </span>
              <div className="flex items-end gap-1.5 h-8 shrink-0 pb-1">
                <span className="w-3.5 h-4 rounded-sm bg-stone-200" />
                <span className="w-3.5 h-6 rounded-sm bg-stone-200" />
                <span className="w-3.5 h-8 rounded-sm bg-[#68269E]" />
                <span className="w-3.5 h-6 rounded-sm bg-stone-200" />
              </div>
            </div>
          </div>

          {/* Card 4: Team Members */}
          <div className="bg-white rounded-md p-4.5 border border-[#F3F4F6] shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#6B7280]">Team Members</span>
              <span className="grid size-7.5 place-items-center rounded-md bg-[#FEF3C7]/60 text-[#D97706]">
                <Users className="size-4 text-[#D97706]" strokeWidth={2} />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-bold text-[#111827]">
                {String(TEAM_MEMBERS === "-" ? "28" : TEAM_MEMBERS)}
              </span>
              <span className="text-xs font-semibold text-[#16A34A] flex items-center gap-0.5 pb-1">
                ▲ 12% vs last month
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Projects Section */}
      <section className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm gap-5">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#111827]">
            Top Projects
          </h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {(showOrgSelector || isSuperAdmin) && (
              <ScopeDropdown
                icon={<Building2 className="size-4 text-[#7CA0F0]" strokeWidth={1.75} />}
                allLabel="All Organizations" emptyLabel="No organizations"
                loading={organizations === null}
                options={(organizations ?? []).map((o) => ({ id: o.id, label: o.label }))}
                selectedId={scopedOrgId} onSelect={handleSelectOrg}
              />
            )}
            <div className="relative flex-1 sm:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#9CA3AF]" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search projects by name, properties"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-4 text-xs text-[#111827] placeholder:text-[#9CA3AF] outline-none shadow-sm transition-all focus:border-[#481B79] focus:bg-white"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={() => { setQuery(""); setPage(1); }}
              title="Clear search"
              aria-label="Clear search"
              className="size-10 p-0 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] grid place-items-center cursor-pointer transition-colors shrink-0 opacity-100 disabled:opacity-100"
            >
              <svg className="size-4.5 fill-[#FF3B30] text-[#FF3B30]" viewBox="0 0 24 24">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
              </svg>
            </Button>
          </div>
        </header>

        <div className="min-h-85 overflow-x-auto">
          <table className="w-full min-w-[950px] text-left border-separate border-spacing-y-1">
            <thead>
              <tr className="bg-[#F5F0FB] text-[#645B73] text-xs sm:text-sm font-semibold rounded-xl">
                <th className="py-3.5 pl-5 rounded-l-xl font-semibold text-[#645B73]">Project</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Customer name</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Location</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Progress</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">DaysOnSite</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">DaysLeft</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Amount Paid</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Total Budget</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Last Update</th>
                <th className="py-3.5 px-3 font-semibold text-[#645B73]">Status</th>
                <th className="py-3.5 pr-5 text-right rounded-r-xl font-semibold text-[#645B73]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2F4]">
              {loading ? (
                <tr><td colSpan={11} className="py-14 text-center text-sm text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading projects…</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={11} className="py-14 text-center text-sm text-[#9CA3AF]">
                  {query ? "No projects match your search." : "No projects found."}
                </td></tr>
              ) : (
                pageRows.map((p) => (
                  <Row
                    key={p.id}
                    p={p}
                    canOpen={!isSuperAdmin}
                    onOpen={() => router.push(`/admin-projects/${encodeURIComponent(p.id)}`)}
                    onEdit={() => setEditProject(p)}
                    onDeleted={loadProjects}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex items-center justify-between px-5 py-3.5 border-t border-[#F0F1F3]">
          <p className="text-[12px] text-[#6B7280]">
            {filtered.length === 0
              ? "No projects"
              : `Showing ${pageStart + 1} to ${Math.min(pageStart + PAGE_SIZE, filtered.length)} of ${filtered.length} projects`}
          </p>
          <div className="flex items-center gap-1.5">
            <PagerButton disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
              <ChevronLeft className="size-4" />
            </PagerButton>
            <span className="grid h-8 min-w-8 place-items-center rounded-sm bg-[#111111] px-2 text-[12px] font-bold text-white">{page}</span>
            <PagerButton disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
              <ChevronRight className="size-4" />
            </PagerButton>
          </div>
        </footer>
      </section>

      <section className="rounded-md border border-[#E5E7EB] bg-white overflow-hidden shadow-sm">
        <header className="px-5 py-3 border-b border-[#F0F1F3]">
          <h2 className="text-[15px] font-bold text-[#111111]">Recent Activity Across Projects</h2>
        </header>
        <ul className="divide-y divide-[#F0F1F3]">
          {RECENT_ACTIVITY.map((a, i) => (
            <ActivityRow key={i} text={a.text} time={a.time} />
          ))}
        </ul>
      </section>

      <AddProjectModal
        open={!!editProject || isCreateOpen}
        onClose={() => { setEditProject(null); setIsCreateOpen(false); }}
        editProject={editProject}
        onSaved={loadProjects}
      />
    </div>
  );
}

function Row({ p, canOpen, onOpen, onEdit, onDeleted }: { p: Project; canOpen: boolean; onOpen: () => void; onEdit: () => void; onDeleted: () => void }) {
  const progressVal = p.progressPercent ?? 80;
  const progressColor = progressVal >= 80 ? "bg-[#16A34A]" : progressVal >= 50 ? "bg-[#C2410C]" : "bg-[#B91C1C]";
  const progressTextColor = progressVal >= 80 ? "text-[#16A34A]" : progressVal >= 50 ? "text-[#C2410C]" : "text-[#B91C1C]";

  return (
    <tr className="text-xs sm:text-sm odd:bg-white even:bg-[#FAFAFA]/90 hover:bg-[#F5F3FF]/40 transition-colors border-b border-[#F1F2F4]/80">
      <Td className="pl-5">
        {canOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="font-bold text-[#111827] text-left hover:text-[#481B79] hover:underline underline-offset-2 cursor-pointer transition-colors"
          >
            {p.name}
          </button>
        ) : (
          <span className="font-bold text-[#111827]">{p.name}</span>
        )}
      </Td>
      <Td className="font-medium text-[#374151]">{p.customerName ?? "Yash pathak"}</Td>
      <Td className="text-[#374151]">{p.location ?? "Bihar, Patna"}</Td>
      <Td>
        <div className="flex items-center gap-2.5">
          <div className="w-20 sm:w-24 h-2 rounded-full bg-stone-100 overflow-hidden shrink-0">
            <div
              className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
              style={{ width: `${Math.min(100, Math.max(0, progressVal))}%` }}
            />
          </div>
          <span className={`text-xs font-bold ${progressTextColor}`}>{progressVal}%</span>
        </div>
      </Td>
      <Td className="text-[#111827] font-medium">{p.daysOnSite ?? "12"}</Td>
      <Td className="text-[#16A34A] font-bold">{p.daysRemaining ?? "330"}</Td>
      <Td className="text-[#EA580C] font-bold">{formatInr(p.amountPaidInr ?? 80000)}</Td>
      <Td className="text-[#111827] font-extrabold">{formatInr(p.totalBudgetInr ?? 11280000)}</Td>
      <Td className="text-[#111827] font-bold text-xs uppercase tracking-wider whitespace-nowrap">{formatDate(p.lastUpdatedAt)}</Td>
      <Td><StatusPill status={p.status} /></Td>
      <Td className="pr-5 text-right">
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
    <div className="flex items-center justify-end gap-1.5 shrink-0">
      {onOpen && (
        <button
          type="button"
          onClick={onOpen}
          title="View project"
          aria-label="View project"
          className="size-7 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] grid place-items-center transition-colors cursor-pointer"
        >
          <Eye className="size-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        title="Edit project"
        aria-label="Edit project"
        className="size-7 rounded-full bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#16A34A] grid place-items-center transition-colors cursor-pointer"
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        title="Delete project"
        aria-label="Delete project"
        className="size-7 rounded-full bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#EF4444] grid place-items-center transition-colors cursor-pointer"
      >
        <Trash2 className="size-3.5" />
      </button>

      {confirmDelete && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !deleting) setConfirmDelete(false); }}
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm delete project"
        >
          <div className="w-full max-w-[380px] rounded-lg bg-white p-6 text-left shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5 animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]">
            <h3 className="text-[15px] font-semibold text-[#111111]">Delete this project?</h3>
            <p className="text-[13px] text-[#6B7280] mt-1.5 leading-relaxed">
              <span className="font-medium text-[#374151]">{p.name}</span> will be permanently deleted. This can&apos;t be undone.
            </p>
            {error && <p className="text-[13px] font-medium text-[#DC2626] mt-3">{error}</p>}

            <div className="flex justify-end gap-2 mt-6">
              <Button
                type="button" variant="secondary" onClick={() => setConfirmDelete(false)}
                disabled={deleting} className="rounded-md"
              >
                Cancel
              </Button>
              <Button
                type="button" variant="secondary" onClick={doDelete} disabled={deleting}
                className="rounded-md bg-[#DC2626] text-white border-transparent hover:bg-[#B91C1C] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                Delete
              </Button>
            </div>
          </div>
        </div>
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
        className="flex items-center gap-2.5 h-9 pl-3 pr-2.5 rounded-sm border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(17,17,17,0.03)] hover:bg-[#FAFBFC] hover:border-[#DDE1E7] transition-colors cursor-pointer">
        {icon}
        <span className="text-[13px] font-medium text-[#374151] whitespace-nowrap max-w-[160px] truncate">{label}</span>
        <ChevronDown className={`size-4 text-[#B6BCC6] ml-0.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="listbox" className="absolute left-0 top-[calc(100%+6px)] w-60 max-h-[320px] overflow-y-auto rounded-md border border-[#EBEDF1] bg-white shadow-[0_8px_24px_-10px_rgba(17,17,17,0.15)] p-1 z-50">
          <ScopeOption label={allLabel} selected={selectedId === null} onClick={() => choose(null)} />
          {loading ? (
            <p className="px-2.5 py-2 text-xs text-[#B6BCC6]">Loading…</p>
          ) : options.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-[#B6BCC6]">{emptyLabel}</p>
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
      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
        selected ? "text-[#111111] font-semibold" : "text-[#6B7280] hover:bg-[#F7F7F8]"
      }`}>
      <span className="flex-1 truncate">{label}</span>
      {selected && <Check className="size-3 text-[#111111] shrink-0" strokeWidth={2.5} />}
    </button>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-3 align-middle ${className}`}>{children}</td>;
}
function Dash() { return <span className="text-[#9CA3AF]">—</span>; }

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-sm border border-[#E5E7EB] bg-white px-4 py-2.5 flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-sm bg-[#EFF5FF] shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF] leading-tight">{label}</p>
        <p className="text-xl font-extrabold text-[#111111] leading-tight truncate" title={value}>{value}</p>
      </div>
    </div>
  );
}

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button
      {...rest}
      variant="secondary"
      disabled={disabled}
      onClick={onClick}
      className="size-8 shrink-0 gap-0 rounded-sm border-[#E5E7EB] bg-white px-0 text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
    >
      {children}
    </Button>
  );
}

function StatusPill({ status }: { status?: string }) {
  const s = status || "In Progress";
  const key = s.toLowerCase();

  let bg = "bg-[#FFEDD5]";
  let text = "text-[#EA580C]";
  let dot = "bg-[#EA580C]";

  if (key.includes("complete") || key.includes("done")) {
    bg = "bg-[#DCFCE7]";
    text = "text-[#16A34A]";
    dot = "bg-[#16A34A]";
  } else if (key.includes("abandon") || key.includes("cancel") || key.includes("delay") || key.includes("risk")) {
    bg = "bg-[#FEE2E2]";
    text = "text-[#EF4444]";
    dot = "bg-[#EF4444]";
  } else if (key.includes("hold")) {
    bg = "bg-[#FEF3C7]";
    text = "text-[#D97706]";
    dot = "bg-[#D97706]";
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${bg} ${text}`}>
      <span className={`size-1.5 rounded-full ${dot}`} />
      {s}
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

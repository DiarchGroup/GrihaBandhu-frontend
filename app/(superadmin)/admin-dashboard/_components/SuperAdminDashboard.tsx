"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, Folder, Layers, Users, Loader2, Search, RotateCcw,
  MoreVertical, ChevronLeft, ChevronRight,
  Pencil, Trash2, Check, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteProject, fetchMyOrganization, fetchOrganizations, fetchProjects, fetchProjectsForOrg, type Organization, type Project } from "@/lib/projects";
import { useScope } from "@/lib/scope";
import { useProjectStatuses } from "@/lib/project-status-store";
import AddProjectModal from "../../admin-projects/_components/AddProjectModal";

const PAGE_SIZE = 5;

const TEAM_MEMBERS = 24;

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

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="rounded-sm border border-[#E5E7EB] bg-white p-5 sm:p-6 flex flex-col gap-5">
        <div className="-mt-1">
          <h1 className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight mb-1">
            {getGreeting()}, {adminName}
          </h1>
          <p className="text-sm text-[#6B7280] leading-relaxed">
            Overview across your organization&apos;s projects.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {isSuperAdmin ? (
            <StatCard
              icon={<Building2 className="size-5 text-[#5B9BF5]" strokeWidth={1.75} />}
              label="Organizations"
              value={organizations === null ? "—" : String(organizations.length)}
            />
          ) : (
            <StatCard
              icon={<Building2 className="size-5 text-[#5B9BF5]" strokeWidth={1.75} />}
              label="Organization" value={resolvedOrgName || "—"}
            />
          )}
          <StatCard
            icon={<Folder className="size-5 text-[#5B9BF5]" strokeWidth={1.75} />}
            label="Projects" value={loading ? "—" : String(totalProjects)}
          />
          <StatCard
            icon={<Layers className="size-5 text-[#5B9BF5]" strokeWidth={1.75} />}
            label="In Progress"
            value={loading ? "—" : String(projects.filter((p) => (p.status ?? "").toLowerCase().includes("progress")).length)}
          />
          <StatCard
            icon={<Users className="size-5 text-[#5B9BF5]" strokeWidth={1.75} />}
            label="Team Members" value={String(TEAM_MEMBERS)}
          />
        </div>
      </div>

      <section className="flex flex-col rounded-sm border border-[#E5E7EB] bg-white overflow-hidden">
        <header className="flex flex-col gap-2.5 px-5 py-2.5 border-b border-[#F0F1F3] lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <h2 className="text-[15px] font-bold text-[#111111] shrink-0">
            Top Projects
          </h2>
          <div className="flex items-center gap-2.5 w-full lg:w-auto lg:justify-end">
            {(showOrgSelector || isSuperAdmin) && (
              <ScopeDropdown
                icon={<Building2 className="size-4 text-[#7CA0F0]" strokeWidth={1.75} />}
                allLabel="All Organizations" emptyLabel="No organizations"
                loading={organizations === null}
                options={(organizations ?? []).map((o) => ({ id: o.id, label: o.label }))}
                selectedId={scopedOrgId} onSelect={handleSelectOrg}
              />
            )}
            <div className="group relative flex-1 lg:flex-none lg:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-[18px] text-[#9CA3AF] transition-colors group-focus-within:text-[#2E6BD6]" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search projects by name, customer or location..."
                className="h-9 w-full rounded-sm border border-[#E5E7EB] bg-[#FAFBFC] pl-11 pr-3 text-[13px] text-[#111111] placeholder:text-[#9CA3AF] shadow-[0_1px_2px_rgba(17,17,17,0.03)] outline-none transition-all focus:border-[#2E6BD6] focus:bg-white focus:ring-4 focus:ring-[#2E6BD6]/10"
              />
            </div>

            <Button
              type="button"
              variant="secondary"
              onClick={() => { setQuery(""); setPage(1); }}
              disabled={!query}
              className="h-9 rounded-sm border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-red-700  hover:bg-[#FEF2F2] hover:border-[#FCA5A5] disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <RotateCcw className="size-4 " /> Clear
            </Button>
          </div>
        </header>

        <div className="min-h-85 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="sticky top-0 z-10 bg-white shadow-[inset_0_-1px_0_#EDEEF1]">
              <tr className="text-[13px] font-semibold tracking-wide text-[#6B7280]">
                <Th className="pl-5">ProjectName</Th>
                <Th>Customer</Th>
                <Th>Location</Th>
                <Th>Progress</Th>
                <Th>DaysOnSite</Th>
                <Th>DaysLeft</Th>
                <Th>AmountPaid</Th>
                <Th>TotalBudget</Th>
                <Th>LastUpdated</Th>
                <Th>Status</Th>
                <Th className="pr-5 text-right">Action</Th>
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

      <section className="rounded-sm border border-[#E5E7EB] bg-white overflow-hidden">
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
        open={!!editProject}
        onClose={() => setEditProject(null)}
        organizations={organizations ?? []}
        defaultOrgId={scopedOrgId}
        editProject={editProject}
        onSaved={loadProjects}
      />
    </div>
  );
}

function Row({ p, canOpen, onOpen, onEdit, onDeleted }: { p: Project; canOpen: boolean; onOpen: () => void; onEdit: () => void; onDeleted: () => void }) {
  const progress = p.progressPercent;
  return (
    <tr className="text-[13px] hover:bg-[#FAFBFC] transition-colors">
      <Td className="pl-5">
        {canOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="font-semibold text-[#111111] text-left hover:text-[#2E6BD6] hover:underline underline-offset-2 cursor-pointer transition-colors"
          >
            {p.name}
          </button>
        ) : (
          <span className="font-semibold text-[#111111]">{p.name}</span>
        )}
      </Td>
      <Td className="text-[#374151]">{p.customerName ?? "—"}</Td>
      <Td className="text-[#6B7280] max-w-[180px] truncate">{p.location ?? "—"}</Td>
      <Td>
        {progress === undefined ? <Dash /> : (
          <span className="font-semibold text-[#111111]">{progress}%</span>
        )}
      </Td>
      <Td className="text-[#374151]">{p.daysOnSite ?? "—"}</Td>
      <Td className={daysLeftColor(p.daysRemaining)}>{p.daysRemaining ?? "—"}</Td>
      <Td className="text-[#374151]">{formatInr(p.amountPaidInr)}</Td>
      <Td className="text-[#374151]">{formatInr(p.totalBudgetInr)}</Td>
      <Td className="text-[#6B7280] whitespace-nowrap">{formatDate(p.lastUpdatedAt)}</Td>
      <Td><StatusPill status={p.status} /></Td>
      <Td className="pr-5 text-right">
        <RowActions p={p} onEdit={onEdit} onDeleted={onDeleted} />
      </Td>
    </tr>
  );
}

function RowActions({ p, onEdit, onDeleted }: { p: Project; onEdit: () => void; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Menu renders fixed (not absolute) so the table's overflow-x-auto can't clip it.
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const openMenu = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setMenuPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const handleEdit = () => {
    setOpen(false);
    onEdit();
  };
  const handleDelete = () => {
    setOpen(false);
    setError(null);
    setConfirmDelete(true);
  };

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
    <div ref={ref} className="relative inline-block text-left">
      <Button
        ref={btnRef}
        type="button"
        variant="ghost"
        aria-label="Row actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="size-7 gap-0 rounded-sm px-0 text-[#9CA3AF] hover:bg-[#F0F1F3] hover:text-[#374151] cursor-pointer"
      >
        <MoreVertical className="size-4" />
      </Button>

      {open && menuPos && (
        <div
          role="menu"
          style={{ top: menuPos.top, right: menuPos.right }}
          className="fixed z-[90] w-36 overflow-hidden rounded-sm border border-[#E5E7EB] bg-white py-1 text-left shadow-[0_10px_30px_-10px_rgba(17,17,17,0.25)] ring-1 ring-black/5"
        >
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            onClick={handleEdit}
            className="h-auto w-full justify-start rounded-none px-3 py-2 text-[13px] font-normal text-[#374151] hover:bg-[#F0F1F3] hover:text-[#374151] cursor-pointer"
          >
            <Pencil className="size-4 text-[#6B7280]" /> Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            onClick={handleDelete}
            className="h-auto w-full justify-start rounded-none px-3 py-2 text-[13px] font-normal text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
          >
            <Trash2 className="size-4" /> Delete
          </Button>
        </div>
      )}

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

// Plain colored text (no pill/background) for the dashboard status column.
function StatusPill({ status }: { status?: string }) {
  if (!status) return <Dash />;
  const key = status.toLowerCase();
  const color =
    key.includes("progress") ? "text-[#2563EB]"
    : key.includes("track") ? "text-[#059669]"
    : key.includes("complete") || key.includes("done") ? "text-[#0F766E]"
    : key.includes("delay") || key.includes("risk") ? "text-[#DC2626]"
    : key.includes("hold") ? "text-[#B45309]"
    : "text-[#6B7280]";
  return <span className={`text-[13px] font-semibold ${color}`}>{status}</span>;
}

function formatInr(n?: number) {
  if (n === undefined) return <Dash />;
  return `₹${n.toLocaleString("en-IN")}`;
}
function formatDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function daysLeftColor(days?: number) {
  if (days === undefined) return "text-[#9CA3AF]";
  if (days <= 30) return "text-[#DC2626] font-semibold";
  if (days <= 90) return "text-[#D97706] font-semibold";
  return "text-[#059669] font-semibold";
}

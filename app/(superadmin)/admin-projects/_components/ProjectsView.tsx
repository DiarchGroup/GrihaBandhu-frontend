"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, Loader2, Search, RotateCcw, X, Plus,
  MoreVertical, ChevronLeft, ChevronRight,
  Pencil, Trash2, ChevronDown, SlidersHorizontal, Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteProject, fetchOrganizations, fetchProjects, fetchProjectsForOrg, orgLabel, type Organization, type Project } from "@/lib/projects";
import { setProjectStatus, useProjectStatuses } from "@/lib/project-status-store";
import AddProjectModal from "./AddProjectModal";

const PAGE_SIZE = 10;

// Progress-filter option label -> inclusive [min, max] percent range.
const PROGRESS_RANGES: Record<string, [number, number]> = {
  "0–25%": [0, 25],
  "26–50%": [26, 50],
  "51–75%": [51, 75],
  "76–100%": [76, 100],
};
const PROGRESS_OPTIONS = Object.keys(PROGRESS_RANGES);

// Scoped to the admin's own org (myOrgId). No org switcher — projects from
// other orgs are never fetched; the org name is shown, not the id.
export default function ProjectsView({ myOrgId, orgName, isSuperAdmin = false }: { myOrgId: string | null; orgName: string; isSuperAdmin?: boolean }) {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  // UI-only filters (not wired to the data yet).
  const [statusFilter, setStatusFilter] = useState("");
  const [progressFilter, setProgressFilter] = useState("");
  const [page, setPage] = useState(1);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Superadmin can scope to any org via the dropdown; org-admins are fixed to
  // their own org. null (superadmin default) = all organizations.
  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  const [orgFilter, setOrgFilter] = useState<string>("");
  const defaultOrgId = isSuperAdmin ? null : (myOrgId ?? null);
  const scopedOrgId = orgFilter ? orgFilter : defaultOrgId;

  // Frontend-only statuses set in the UI, shared with the dashboard.
  const statusOverrides = useProjectStatuses();

  // Org used by AddProjectModal + the scope chip. For superadmin it follows the
  // dropdown selection; for org-admins it's their own org.
  const myOrg: Organization | null =
    scopedOrgId
      ? { id: scopedOrgId, label: organizations?.find((o) => o.id === scopedOrgId)?.label || orgName || orgLabel(scopedOrgId) }
      : null;

  // Superadmin needs the org list for the dropdown.
  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    fetchOrganizations().then((orgs) => active && setOrganizations(orgs));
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
  }, [scopedOrgId, isSuperAdmin]);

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

  // Frontend-only status change: write to the shared store (not the backend).
  const handleStatusChange = useCallback((projectId: string, status: string) => {
    setProjectStatus(projectId, status);
  }, []);

  // Overlay the UI-set statuses on top of whatever the backend returned.
  const withStatus = useMemo(
    () => projects.map((p) => (statusOverrides[p.id] ? { ...p, status: statusOverrides[p.id] } : p)),
    [projects, statusOverrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const range = PROGRESS_RANGES[progressFilter];
    const status = statusFilter.toLowerCase();
    return withStatus.filter((p) => {
      const matchesQuery =
        !q || [p.name, p.customerName, p.location].some((v) => v?.toLowerCase().includes(q));
      const matchesProgress =
        !range || (p.progressPercent !== undefined && p.progressPercent >= range[0] && p.progressPercent <= range[1]);
      const matchesStatus = !status || (p.status ?? "").toLowerCase() === status;
      return matchesQuery && matchesProgress && matchesStatus;
    });
  }, [withStatus, query, progressFilter, statusFilter]);

  const totalProjects = projects.length;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const scopeLabel = myOrg ? myOrg.label : isSuperAdmin ? "All Organizations" : "—";

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div>
          <h1 className="text-[28px] lg:text-[34px] font-extrabold tracking-tight text-[#111111] leading-none">
            Projects
          </h1>
          <p className="text-sm text-[#6B7280] leading-relaxed mt-1.5">
            Projects in your organization.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 shrink-0">
          <div className="flex h-11 items-center gap-1.5 rounded-lg border border-[#E8EAED] bg-[#FAFBFC] px-4">
            <span className="text-lg font-bold text-[#111111] tabular-nums">
              {loading ? "—" : totalProjects}
            </span>
            <span className="text-[13px] font-medium text-[#6B7280]">Projects</span>
          </div>

          <Button
            type="button"
            onClick={() => setAddOpen(true)}
            className="h-11 gap-2 rounded-lg bg-[#2B5D97] px-5 text-[13px] font-semibold text-white hover:bg-[#254F81] cursor-pointer shrink-0"
          >
            <Plus className="size-4" strokeWidth={2.5} /> Add Project
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-lg border border-[#E8EAED] bg-white p-2.5 shadow-[0_1px_3px_rgba(17,17,17,0.04)] lg:flex-row lg:items-center lg:gap-0">
        <div className="flex items-center gap-2 lg:pr-2.5 lg:mr-2.5 lg:border-r lg:border-[#EDEEF1]">
          {isSuperAdmin && (
            <OrgSelect
              value={orgFilter}
              onChange={(v) => { setOrgFilter(v); setPage(1); }}
              loading={organizations === null}
              options={organizations ?? []}
            />
          )}
          <FilterSelect
            icon={<SlidersHorizontal className="size-4" strokeWidth={1.75} />}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            placeholder="All Status"
            options={[...STATUS_OPTIONS]}
          />
          <FilterSelect
            icon={<Activity className="size-4" strokeWidth={1.75} />}
            value={progressFilter}
            onChange={(v) => { setProgressFilter(v); setPage(1); }}
            placeholder="Any Progress"
            options={PROGRESS_OPTIONS}
          />
        </div>

        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-[18px] text-[#4B5563] transition-colors group-focus-within:text-[#2E6BD6]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search projects by name, customer or location..."
            className="h-10 w-full rounded-md bg-transparent pl-11 pr-10 text-[13px] font-medium text-[#111111] placeholder:text-[#6B7280] outline-none transition-all focus:bg-[#FAFBFC]"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-full text-[#4B5563] hover:bg-[#F0F1F3] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="lg:pl-2.5 lg:ml-2.5 lg:border-l lg:border-[#EDEEF1]">
          <Button
            type="button"
            variant="ghost"
            onClick={() => { setQuery(""); setStatusFilter(""); setProgressFilter(""); setOrgFilter(""); setPage(1); }}
            disabled={!query && !statusFilter && !progressFilter && !orgFilter}
            className="h-10 gap-1.5 rounded-md px-3.5 text-[13px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <RotateCcw className="size-4" /> Reset
          </Button>
        </div>
      </div>

      <section className="flex flex-col rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-[#F0F1F3]">
          <h2 className="text-[15px] font-bold text-[#111111]">Projects</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-[12px] font-semibold text-[#6B7280]">
            <Building2 className="size-3.5 text-[#9CA3AF]" strokeWidth={1.75} />
            {scopeLabel}
          </span>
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
                  {query || progressFilter || statusFilter ? "No projects match your filters." : "No projects found."}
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
                    onStatusChange={handleStatusChange}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex items-center justify-between rounded-lg border border-[#E8EAED] bg-white px-5 py-3 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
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
      </div>

      <AddProjectModal
        open={addOpen || !!editProject}
        onClose={() => { setAddOpen(false); setEditProject(null); }}
        organizations={myOrg ? [myOrg] : []}
        defaultOrgId={myOrgId}
        editProject={editProject}
        onSaved={loadProjects}
      />
    </div>
  );
}

function Row({ p, canOpen, onOpen, onEdit, onDeleted, onStatusChange }: { p: Project; canOpen: boolean; onOpen: () => void; onEdit: () => void; onDeleted: () => void; onStatusChange: (id: string, status: string) => void }) {
  const progress = p.progressPercent;
  return (
    <tr className="text-[13px] hover:bg-[#F5F8FE] transition-colors">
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
      <Td><StatusSelect status={p.status} onChange={(s) => onStatusChange(p.id, s)} /></Td>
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
  // Fixed-position menu (not absolute) so the table's overflow-x-auto can't clip it.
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

// Native select styled as a compact toolbar filter chip. UI-only for now.
function FilterSelect({
  icon, value, onChange, placeholder, options,
}: {
  icon: React.ReactNode; value: string; onChange: (v: string) => void;
  placeholder: string; options: string[];
}) {
  const active = value !== "";
  return (
    <div
      className={`group relative flex items-center rounded-sm border bg-white transition-colors ${
        active ? "border-[#D3DAE3]" : "border-[#E8EAED] hover:border-[#D3DAE3]"
      }`}
    >
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors group-hover:text-[#6B7280]">
        {icon}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 appearance-none rounded-sm bg-transparent pl-9 pr-8 text-[13px] font-medium text-[#6B7280] outline-none cursor-pointer"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#9CA3AF] transition-colors group-hover:text-[#6B7280]" />
    </div>
  );
}

// Org scope selector (superadmin only). "" = All Organizations.
function OrgSelect({
  value, onChange, loading, options,
}: {
  value: string; onChange: (v: string) => void; loading: boolean; options: Organization[];
}) {
  const active = value !== "";
  return (
    <div
      className={`group relative flex items-center rounded-sm border bg-white transition-colors ${
        active ? "border-[#D3DAE3]" : "border-[#E8EAED] hover:border-[#D3DAE3]"
      }`}
    >
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors group-hover:text-[#6B7280]">
        <Building2 className="size-4" strokeWidth={1.75} />
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 appearance-none rounded-sm bg-transparent pl-9 pr-8 text-[13px] font-medium text-[#6B7280] outline-none cursor-pointer"
      >
        <option value="">{loading ? "Loading…" : "All Organizations"}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#9CA3AF] transition-colors group-hover:text-[#6B7280]" />
    </div>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "", onClick }: { children: React.ReactNode; className?: string; onClick?: React.MouseEventHandler<HTMLTableCellElement> }) {
  return <td onClick={onClick} className={`px-3 py-3 align-middle ${className}`}>{children}</td>;
}
function Dash() { return <span className="text-[#9CA3AF]">—</span>; }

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

// Selectable status options and their pill colors.
const STATUS_OPTIONS = ["On Track", "In Progress", "Delayed", "Completed", "On Hold"] as const;

function statusStyles(status?: string): string {
  const key = (status ?? "").toLowerCase();
  if (key.includes("progress")) return "text-[#2563EB] bg-[#EFF5FF] ring-[#DCE9FE]";
  if (key.includes("track")) return "text-[#059669] bg-[#ECFDF5] ring-[#C7EDD9]";
  if (key.includes("complete") || key.includes("done")) return "text-[#0F766E] bg-[#ECFDF7] ring-[#C3EDE4]";
  if (key.includes("delay") || key.includes("risk")) return "text-[#DC2626] bg-[#FEF2F2] ring-[#FBD5D5]";
  if (key.includes("hold")) return "text-[#B45309] bg-[#FFF7ED] ring-[#FBE2C0]";
  return "text-[#6B7280] bg-[#F3F4F6] ring-[#E5E7EB]";
}

// Editable status pill: a colored native select the admin can change inline.
function StatusSelect({ status, onChange }: { status?: string; onChange: (status: string) => void }) {
  const value = STATUS_OPTIONS.find((o) => o.toLowerCase() === (status ?? "").toLowerCase()) ?? "";
  return (
    <div
      className={`relative inline-flex items-center rounded-sm ring-1 ring-inset ${statusStyles(value)}`}
      onClick={(e) => e.stopPropagation()}
    >
      <span className="pointer-events-none absolute left-2 size-1.5 rounded-full bg-current opacity-70" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-transparent pl-5 pr-6 py-1 text-[11px] font-semibold text-current outline-none cursor-pointer"
      >
        <option value="" disabled>Set status</option>
        {STATUS_OPTIONS.map((o) => (
          <option key={o} value={o} className="text-[#111111]">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 size-3 text-current opacity-70" />
    </div>
  );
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

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, Folder, Loader2, Search, RotateCcw, X, Plus,
  MoreVertical, ChevronLeft, ChevronRight,
  Pencil, Trash2, Check, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteProject, fetchOrganizations, fetchProjectsForOrg, type Organization, type Project } from "@/lib/projects";
import { useScope } from "@/lib/scope";
import AddProjectModal from "./AddProjectModal";

const PAGE_SIZE = 10;

export default function ProjectsView() {
  const router = useRouter();
  const { selectedOrg, setSelectedOrg } = useScope();
  // Depend on the id string, not the object — useScope() rebuilds selectedOrg from the URL each render.
  const selectedOrgId = selectedOrg?.id ?? null;

  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const handleSelectOrg = useCallback(
    (orgId: string | null) => {
      setSelectedOrg(orgId ? organizations?.find((o) => o.id === orgId) ?? null : null);
    },
    [organizations, setSelectedOrg],
  );

  useEffect(() => {
    let active = true;
    fetchOrganizations().then((orgs) => active && setOrganizations(orgs));
    return () => { active = false; };
  }, []);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    let list: Project[];
    if (selectedOrgId) {
      list = await fetchProjectsForOrg(selectedOrgId);
    } else {
      const orgs = await fetchOrganizations();
      const perOrg = await Promise.all(orgs.map((o) => fetchProjectsForOrg(o.id)));
      list = perOrg.flat();
    }
    setProjects(list);
    setLoading(false);
  }, [selectedOrgId]);

  useEffect(() => {
    let active = true;
    setPage(1);
    (async () => {
      setLoading(true);
      let list: Project[];
      if (selectedOrgId) {
        list = await fetchProjectsForOrg(selectedOrgId);
      } else {
        const orgs = await fetchOrganizations();
        const perOrg = await Promise.all(orgs.map((o) => fetchProjectsForOrg(o.id)));
        list = perOrg.flat();
      }
      if (active) { setProjects(list); setLoading(false); }
    })();
    return () => { active = false; };
  }, [selectedOrgId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      [p.name, p.customerName, p.location].some((v) => v?.toLowerCase().includes(q))
    );
  }, [projects, query]);

  const totalProjects = projects.length;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const scopeLabel = selectedOrg ? selectedOrg.label : "All Organizations";

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-lg border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div>
          <h1 className="text-[28px] lg:text-[34px] font-extrabold tracking-tight text-[#111111] leading-none">
            Projects
          </h1>
          <p className="text-sm text-[#6B7280] leading-relaxed mt-1.5">
            All projects across the platform.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 shrink-0">
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 place-items-center rounded-lg bg-[#EFF5FF] shrink-0 ring-1 ring-[#DCE9FE]">
              <Folder className="size-[22px] text-[#5B9BF5]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF] leading-tight">
                No. of Projects
              </p>
              <p className="text-2xl font-extrabold text-[#111111] leading-tight mt-0.5">
                {loading ? "—" : totalProjects}
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => setAddOpen(true)}
            className="h-11 gap-2 rounded-md bg-[#2E6BD6] px-5 text-[13px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(46,107,214,0.4)] hover:bg-[#2559B8] cursor-pointer shrink-0"
          >
            <Plus className="size-4" strokeWidth={2.5} /> Add Project
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-lg border border-[#E8EAED] bg-white p-2.5 shadow-[0_1px_3px_rgba(17,17,17,0.04)] lg:flex-row lg:items-center lg:gap-0">
        <div className="lg:pr-2.5 lg:mr-2.5 lg:border-r lg:border-[#EDEEF1]">
          <ScopeDropdown
            icon={<Building2 className="size-4 text-[#2E6BD6]" strokeWidth={1.75} />}
            allLabel="All Organizations" emptyLabel="No organizations"
            loading={organizations === null}
            options={(organizations ?? []).map((o) => ({ id: o.id, label: o.label }))}
            selectedId={selectedOrgId} onSelect={handleSelectOrg}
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
            onClick={() => { setQuery(""); setPage(1); }}
            disabled={!query}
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
                  {query ? "No projects match your search." : "No projects found."}
                </td></tr>
              ) : (
                pageRows.map((p) => (
                  <Row
                    key={p.id}
                    p={p}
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
        organizations={organizations ?? []}
        defaultOrgId={selectedOrgId}
        editProject={editProject}
        onSaved={loadProjects}
      />
    </div>
  );
}

function Row({ p, onOpen, onEdit, onDeleted }: { p: Project; onOpen: () => void; onEdit: () => void; onDeleted: () => void }) {
  const progress = p.progressPercent;
  return (
    <tr
      onClick={onOpen}
      className="text-[13px] hover:bg-[#F5F8FE] transition-colors cursor-pointer"
    >
      <Td className="pl-5 font-semibold text-[#111111]">{p.name}</Td>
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
      <Td className="pr-5 text-right" onClick={(e) => e.stopPropagation()}>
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
    <div ref={ref} className="relative w-full lg:w-auto lg:shrink-0">
      <button type="button" onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox" aria-expanded={open}
        className="flex items-center gap-2.5 h-10 pl-3 pr-2.5 rounded-md bg-transparent hover:bg-[#F5F6F8] transition-colors cursor-pointer w-full lg:w-56">
        {icon}
        <span className="text-[13px] font-semibold text-[#111111] whitespace-nowrap max-w-[160px] truncate">{label}</span>
        <ChevronDown className={`size-4 text-[#4B5563] ml-0.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="listbox" className="absolute left-0 top-[calc(100%+6px)] w-60 max-h-[320px] overflow-y-auto rounded-md border border-[#EBEDF1] bg-white shadow-[0_8px_24px_-10px_rgba(17,17,17,0.15)] p-1 z-50">
          <ScopeOption label={allLabel} selected={selectedId === null} onClick={() => choose(null)} />
          {loading ? (
            <p className="px-2.5 py-2 text-xs text-[#6B7280]">Loading…</p>
          ) : options.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-[#6B7280]">{emptyLabel}</p>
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
        selected ? "text-[#111111] font-semibold bg-[#F3F4F6]" : "text-[#374151] hover:bg-[#F7F7F8]"
      }`}>
      <span className="flex-1 truncate">{label}</span>
      {selected && <Check className="size-3 text-[#111111] shrink-0" strokeWidth={2.5} />}
    </button>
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

function StatusPill({ status }: { status?: string }) {
  if (!status) return <Dash />;
  const key = status.toLowerCase();
  const styles =
    key.includes("progress") ? "text-[#2563EB] bg-[#EFF5FF]"
    : key.includes("track") ? "text-[#059669] bg-[#ECFDF5]"
    : key.includes("not started") || key.includes("pending") ? "text-[#6B7280] bg-[#F3F4F6]"
    : key.includes("complete") || key.includes("done") ? "text-[#059669] bg-[#ECFDF5]"
    : key.includes("delay") || key.includes("risk") ? "text-[#DC2626] bg-[#FEF2F2]"
    : "text-[#6B7280] bg-[#F3F4F6]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[11px] font-semibold ${styles}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" /> {status}
    </span>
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

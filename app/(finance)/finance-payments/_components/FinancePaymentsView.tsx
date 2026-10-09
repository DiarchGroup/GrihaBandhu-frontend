"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2, Loader2, Search, RotateCcw, X,
  Eye, CreditCard, ClipboardList, Camera, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronDown, Check,
  SlidersHorizontal, Activity, MapPin, IndianRupee, Wallet, User, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/filter-select";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { deleteProject, fetchMyProjects, projectMatchesQuery, sortProjectsByLastEditedOrAdded, updateProject, type Project } from "@/lib/projects";
import { PROJECT_STATUSES, toProjectStatus } from "@/lib/project-status";
import { useProjectsAccess } from "@/lib/client/use-projects-access";
import { PERMISSIONS, hasPermission, type ProjectAccess } from "@/lib/permissions";
import { isDemoProject } from "@/lib/demo";
import { toCamelCase } from "@/lib/utils";
import DemoProjectTag from "@/components/dashboard/DemoProjectTag";

const PAGE_SIZE = 8;

const PROGRESS_RANGES: Record<string, [number, number]> = {
  "0–25%": [0, 25],
  "26–50%": [26, 50],
  "51–75%": [51, 75],
  "76–100%": [76, 100],
};
const PROGRESS_OPTIONS = Object.keys(PROGRESS_RANGES);
const STATUS_OPTIONS = PROJECT_STATUSES;

export default function FinancePaymentsView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [progressFilter, setProgressFilter] = useState("");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"list" | "grid">("list");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    const list = await fetchMyProjects();
    setProjects(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const list = await fetchMyProjects();
      if (active) { setProjects(sortProjectsByLastEditedOrAdded(list)); setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const { accessById } = useProjectsAccess(projectIds);

  const [statusError, setStatusError] = useState<{ id: string; name: string; message: string } | null>(null);

  const handleStatusChange = async (id: string, newStatus: string) => {
    const validated = toProjectStatus(newStatus);
    if (!validated) return;

    setStatusError(null);
    const prev = projects;
    setProjects((curr) => curr.map((p) => (p.id === id ? { ...p, status: validated } : p)));

    try {
      const updated = await updateProject(id, { status: validated });
      setProjects((curr) => curr.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      setProjects(prev);
      const target = prev.find((p) => p.id === id);
      setStatusError({
        id,
        name: target?.name ?? "Project",
        message: err instanceof Error ? err.message : "Failed to update project status",
      });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const range = PROGRESS_RANGES[progressFilter];
    const status = statusFilter.toLowerCase();
    return projects.filter((p) => {
      const matchesQuery = !q || projectMatchesQuery(p, q);
      const matchesProgress =
        !range || (p.progressPercent !== undefined && p.progressPercent >= range[0] && p.progressPercent <= range[1]);
      const matchesStatus = !status || (p.status ?? "").toLowerCase() === status;
      return matchesQuery && matchesProgress && matchesStatus;
    });
  }, [projects, query, progressFilter, statusFilter]);

  const totalProjects = projects.length;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:py-5">
        <h1 className="font-[Canela,serif] text-[26px] lg:text-[30px] font-bold tracking-tight text-white! leading-none">
          Projects
        </h1>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 rounded-full bg-[#141312] p-1">
            <ViewToggle active={view === "list"} onClick={() => setView("list")} icon={<ChecklistIcon />} label="List View" />
            <ViewToggle active={view === "grid"} onClick={() => setView("grid")} icon={<GridIcon />} label="Grid View" />
          </div>

          <div className="flex h-[62px] items-center gap-3 rounded-2xl border border-[#C9A24D]/55 bg-[#0E0D0C] px-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D]">
              <ChecklistBoxIcon />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-medium text-white/85">Assigned Projects</span>
              <span className="block text-[19px] font-bold text-[#C9A24D] tabular-nums">
                {loading ? "—" : totalProjects}
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <div className="flex items-center gap-2">
          <FilterSelect
            icon={<SlidersHorizontal className="size-3.5" strokeWidth={1.75} />}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            placeholder="Status"
            options={[...STATUS_OPTIONS]}
          />
          <FilterSelect
            icon={<Activity className="size-3.5" strokeWidth={1.75} />}
            value={progressFilter}
            onChange={(v) => { setProgressFilter(v); setPage(1); }}
            placeholder="Any Progress"
            options={PROGRESS_OPTIONS}
          />
        </div>

        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-4 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search projects by name, customer, location or status..."
            className="h-11 w-full rounded-full bg-[#161514] pl-11 pr-10 text-[12.5px] text-white placeholder:text-white/40 outline-none transition-colors focus:bg-[#1B1A19]"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-full text-white/45 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={() => { setQuery(""); setStatusFilter(""); setProgressFilter(""); setPage(1); }}
          disabled={!query && !statusFilter && !progressFilter}
          className="h-11 shrink-0 gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] hover:bg-[#F04438]/10 hover:text-[#F04438] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </Button>
      </div>

      {statusError && (
        <p role="alert" className="relative z-10 flex items-start gap-2 rounded-lg bg-[#F04438]/[0.09] px-3 py-2 text-[12px] font-medium leading-snug text-[#F04438] ring-1 ring-inset ring-[#F04438]/25">
          <AlertCircle className="mt-px size-3.5 shrink-0" />
          <span className="min-w-0">
            <span className="font-bold">{statusError.name}</span>
            <span className="text-[#F04438]/70"> — </span>
            {statusError.message}
          </span>
        </p>
      )}

      {view === "list" ? (
        <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
          <header className="px-2 pb-4">
            <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Projects You Manage</h2>
          </header>

          <div className="no-scrollbar h-[542px] overflow-auto">
            <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left">
              <thead>
                <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                  <Th className="rounded-l-xl pl-5">Project</Th>
                  <Th>Customer name</Th>
                  <Th>Location</Th>
                  <Th>Progress</Th>
                  <Th>Amount Paid</Th>
                  <Th>Total Budget</Th>
                  <Th>Status</Th>
                  <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="py-14 text-center text-sm text-white/45">
                    <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading projects…</span>
                  </td></tr>
                ) : pageRows.length === 0 ? (
                  <tr><td colSpan={8} className="py-14 text-center text-sm text-white/45">
                    {query || progressFilter || statusFilter
                      ? "No projects match your filters."
                      : "You have no projects assigned yet."}
                  </td></tr>
                ) : (
                  pageRows.map((p, i) => (
                    <Row
                      key={p.id}
                      p={p}
                      index={i}
                      access={accessById[p.id]}
                      onStatusChange={handleStatusChange}
                      onDeleted={(id) => setProjects((curr) => curr.filter((x) => x.id !== id))}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="min-h-85">
          {loading ? (
            <div className="flex h-85 items-center justify-center text-sm text-white/45">
              <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading projects…</span>
            </div>
          ) : pageRows.length === 0 ? (
            <div className="flex h-85 items-center justify-center text-sm text-white/45">
              {query || progressFilter || statusFilter
                ? "No projects match your filters."
                : "You have no projects assigned yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-3">
              {pageRows.map((p) => (
                <ProjectCard
                  key={p.id}
                  p={p}
                  access={accessById[p.id]}
                  onDeleted={(id) => setProjects((curr) => curr.filter((x) => x.id !== id))}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] text-white/50">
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
              <span key={`gap-${i}`} className="px-1 text-[13px] text-white/35">…</span>
            ) : (
              <Button
                key={n}
                variant="secondary"
                onClick={() => setPage(n as number)}
                aria-current={n === page ? "page" : undefined}
                className={`size-11 shrink-0 rounded-full text-[13px] font-bold cursor-pointer ${
                  n === page
                    ? "bg-[#241E12] text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/60 hover:bg-[#241E12]"
                    : "border-white/[0.09] bg-[#191817] text-white/70 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {n}
              </Button>
            ),
          )}
          <PagerButton disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
            <ChevronRight className="size-4" />
          </PagerButton>
        </div>
      </div>
    </div>
  );
}

function Row({
  p,
  index,
  access,
  onStatusChange,
  onDeleted,
}: {
  p: Project;
  index: number;
  access?: ProjectAccess;
  onStatusChange: (id: string, status: string) => void;
  onDeleted?: (id: string) => void;
}) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canView =
    hasPermission(access, PERMISSIONS.projectView) ||
    hasPermission(access, "project:view") ||
    !access;

  const canPayment =
    hasPermission(access, PERMISSIONS.paymentView) ||
    hasPermission(access, "payment:view") ||
    hasPermission(access, PERMISSIONS.paymentMilestoneManage) ||
    hasPermission(access, PERMISSIONS.paymentTriggerRequest) ||
    hasPermission(access, PERMISSIONS.paymentMarkPaid);

  const canBoq =
    hasPermission(access, PERMISSIONS.boqView) ||
    hasPermission(access, "boq:view");

  const canCamera =
    hasPermission(access, PERMISSIONS.cameraView) ||
    hasPermission(access, "camera:view");

  const canDelete =
    hasPermission(access, PERMISSIONS.projectDelete) ||
    hasPermission(access, "project:delete");

  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  const href = `/finance-payments/${encodeURIComponent(p.id)}`;

  const openRow = (e: React.MouseEvent<HTMLTableRowElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    window.getSelection()?.removeAllRanges();
    router.push(href);
  };

  const doDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteProject(p.id);
      setDeleting(false);
      setConfirmDelete(false);
      onDeleted?.(p.id);
    } catch (err) {
      setDeleting(false);
      setDeleteError(err instanceof Error ? err.message : "Failed to delete project");
    }
  };

  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";

  return (
    <tr
      className="group cursor-pointer text-[12.5px]"
      onDoubleClick={openRow}
      title={`Double-click to open ${p.name}`}
    >
      <Td className={`${cell} pl-5`}>
        <div className="inline-flex items-center gap-2 flex-wrap">
          <Link href={href} className="font-medium text-white! underline-offset-2 hover:underline capitalize">
            {toCamelCase(p.name)}
          </Link>
          {isDemo && <DemoProjectTag />}
        </div>
      </Td>
      <Td className={`${cell} text-white/80 capitalize`}>{toCamelCase(p.customerName) || "—"}</Td>
      <Td className={`${cell} text-white/70`}>
        <span className="block max-w-[180px] truncate capitalize" title={p.location ? toCamelCase(p.location) : undefined}>
          {toCamelCase(p.location) || "—"}
        </span>
      </Td>
      <Td className={cell}><ProgressBar value={p.progressPercent} /></Td>
      <Td className={`${cell} font-semibold text-[#F97316]`}>{formatInr(p.amountPaidInr)}</Td>
      <Td className={`${cell} text-white`}>{formatInr(p.totalBudgetInr)}</Td>
      <Td className={cell}>
        {hasPermission(access, PERMISSIONS.projectEdit) ? (
          <StatusSelect status={p.status} onChange={(s) => onStatusChange(p.id, s)} />
        ) : (
          <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${statusText(p.status)}`}>
            <span className="size-1 shrink-0 rounded-full bg-current" />
            <span className="whitespace-nowrap">{p.status || "—"}</span>
          </span>
        )}
      </Td>
      <Td className={`${cell} pr-5 text-center`}>
        <div className="flex items-center justify-center gap-2">
          {canView && (
            <Link
              href={href}
              aria-label={`View ${p.name}`}
              title="View project"
              style={{ color: "#EAB308" }}
              className="p-1 text-[#EAB308] hover:text-[#FACC15] transition-colors cursor-pointer"
            >
              <Eye className="size-4 text-[#EAB308]" strokeWidth={2} />
            </Link>
          )}
          {canPayment && (
            <Link
              href={`${href}?tab=payments`}
              aria-label={`Payments ${p.name}`}
              title="Payments & milestones"
              style={{ color: "#3B82F6" }}
              className="p-1 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              <CreditCard className="size-4 text-[#3B82F6]" strokeWidth={2} />
            </Link>
          )}
          {canBoq && (
            <Link
              href={`${href}?tab=boq`}
              aria-label={`BOQ ${p.name}`}
              title="BOQ & estimates"
              style={{ color: "#22C55E" }}
              className="p-1 text-[#22C55E] hover:text-[#4ADE80] transition-colors cursor-pointer"
            >
              <ClipboardList className="size-4 text-[#22C55E]" strokeWidth={2} />
            </Link>
          )}
          {canCamera && (
            <Link
              href={`${href}?tab=camera`}
              aria-label={`Camera ${p.name}`}
              title="Live site camera"
              style={{ color: "#A855F7" }}
              className="p-1 text-[#A855F7] hover:text-[#C084FC] transition-colors cursor-pointer"
            >
              <Camera className="size-4 text-[#A855F7]" strokeWidth={2} />
            </Link>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => { setDeleteError(null); setConfirmDelete(true); }}
              aria-label={`Delete ${p.name}`}
              title="Delete project"
              className="p-1 text-[#EF4444] hover:text-[#F87171] transition-colors cursor-pointer"
            >
              <Trash2 className="size-4" strokeWidth={2} />
            </button>
          )}
          {!canView && !canPayment && !canBoq && !canCamera && !canDelete && (
            <span className="text-zinc-500">—</span>
          )}
        </div>
        {confirmDelete && (
          <ConfirmDeleteModal
            eyebrow="Delete project"
            body={<><span className="font-medium text-white/85">{p.name}</span> will be permanently deleted.</>}
            details={["All payments and milestones", "Project data and records"]}
            confirmLabel={deleting ? "Deleting…" : "Delete project"}
            error={deleteError}
            onCancel={() => { if (!deleting) setConfirmDelete(false); }}
            onConfirm={doDelete}
          />
        )}
      </Td>
    </tr>
  );
}

function ProgressBar({ value }: { value?: number }) {
  if (value === undefined) return <Dash />;
  const text = value >= 80 ? "text-[#22C55E]" : value >= 50 ? "text-[#F97316]" : "text-[#EF4444]";
  return (
    <span className={`text-xs font-bold tabular-nums !font-sans ${text}`}>{value}%</span>
  );
}

function ViewToggle({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-[34px] items-center gap-2 rounded-full px-3.5 text-[12.5px] transition-colors cursor-pointer ${
        active ? "bg-[#241E12] text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/60" : "text-white hover:bg-white/[0.05]"
      }`}
    >
      {icon} {label}
    </button>
  );
}

function ChecklistIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d="M2.5 5.5L4 7L6.5 4" />
      <path d="M2.5 10.5L4 12L6.5 9" />
      <path d="M2.5 15.5L4 17L6.5 14" />
      <path d="M9.5 5.5H17.5" />
      <path d="M9.5 10.5H17.5" />
      <path d="M9.5 15.5H17.5" />
    </svg>
  );
}

function GridIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <rect x="2.5" y="2.5" width="15" height="15" rx="4" />
      <path d="M7.5 2.5V17.5" />
      <path d="M12.5 2.5V17.5" />
      <path d="M2.5 7.5H17.5" />
      <path d="M2.5 12.5H17.5" />
    </svg>
  );
}

function ChecklistBoxIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <rect x="2.5" y="2.5" width="15" height="15" rx="4.5" />
      <path d="M6.5 10L8.75 12.25L13.5 7.5" />
    </svg>
  );
}

function ProjectCard({
  p,
}: {
  p: Project;
  access?: ProjectAccess;
  onDeleted?: (id: string) => void;
}) {
  const router = useRouter();
  const href = `/finance-payments/${encodeURIComponent(p.id)}`;

  const openCard = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    window.getSelection()?.removeAllRanges();
    router.push(href);
  };

  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";

  return (
    <article
      onClick={openCard}
      title={`Open ${p.name}`}
      className="flex cursor-pointer flex-col gap-3.5 rounded-2xl border border-[#C9923B]/80 bg-[#121214] p-3.5 sm:p-4 shadow-[0_0_24px_rgba(201,146,59,0.12)] transition-all hover:border-[#E5C158] hover:shadow-[0_0_32px_rgba(201,146,59,0.25)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="truncate text-base sm:text-[17px] font-bold text-white">
              <Link href={href} className="text-white hover:underline capitalize">
                {p.name}
              </Link>
            </h3>
            {isDemo && <DemoProjectTag />}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} />
              <span className="truncate">{(p as any).organizationName ?? (p as any).org_name ?? "Diarch"}</span>
            </span>
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
              <span className="truncate capitalize" title={p.location ? toCamelCase(p.location) : undefined}>{toCamelCase(p.location) || "—"}</span>
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center pt-0.5">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#E5C158]">
            <span className="size-1.5 shrink-0 rounded-full bg-[#E5C158]" />
            <span className="whitespace-nowrap capitalize">{p.status || "In Progress"}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CardStat icon={<Activity className="size-[18px] text-zinc-400" strokeWidth={1.75} />} label="Progress">
          <span className={`text-[15px] font-bold tabular-nums ${
            p.progressPercent === undefined ? "text-zinc-500" : p.progressPercent >= 80 ? "text-[#22C55E]" : p.progressPercent >= 50 ? "text-[#F97316]" : "text-[#DC2626]"
          }`}>
            {p.progressPercent !== undefined ? `${Math.round(p.progressPercent)}%` : "—"}
          </span>
        </CardStat>
        <CardStat icon={<User className="size-[18px] text-zinc-400" strokeWidth={1.75} />} label="Customer name">
          <span className="text-[15px] font-bold text-white capitalize">{p.customerName ?? "—"}</span>
        </CardStat>
        <CardStat icon={<Wallet className="size-[18px] text-zinc-400" strokeWidth={1.75} />} label="Amount Paid">
          <span className="text-[15px] font-bold text-[#F97316] tabular-nums">{formatInr(p.amountPaidInr)}</span>
        </CardStat>
        <CardStat icon={<IndianRupee className="size-[18px] text-zinc-400" strokeWidth={1.75} />} label="Total budget">
          <span className="text-[15px] font-bold text-white font-serif tabular-nums">{formatInr(p.totalBudgetInr)}</span>
        </CardStat>
      </div>
    </article>
  );
}

function CardStat({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-[#1A1A1D] px-3.5 py-2.5 border border-white/[0.04]">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.05] text-zinc-400">{icon}</span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[11.5px] font-medium text-zinc-400 whitespace-nowrap">{label}</span>
        <span className="mt-0.5 block truncate">{children}</span>
      </span>
    </div>
  );
}

function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const start = Math.min(Math.max(1, page - 1), pageCount - 3);
  for (let n = start; n < start + 3; n++) out.push(n);
  if (start + 3 < pageCount) out.push("…");
  out.push(pageCount);
  return out;
}

function useDropdown(items: string[], value: string, commit: (v: string) => void) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) setActiveIndex(Math.max(0, items.indexOf(value)));
  }, [open, value, items]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.min(i + 1, items.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open && items[activeIndex] !== undefined) { commit(items[activeIndex]); setOpen(false); }
        else setOpen(true);
        break;
      case "Escape":
        if (open) { e.preventDefault(); setOpen(false); }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return { open, setOpen, activeIndex, setActiveIndex, rootRef, panelRef, onKeyDown };
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}
function Dash() { return <span className="text-white/35">—</span>; }

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button
      {...rest}
      variant="secondary"
      disabled={disabled}
      onClick={onClick}
      className="size-11 shrink-0 gap-0 rounded-full border-white/[0.09] bg-[#191817] px-0 text-white/70 hover:bg-white/[0.06] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
    >
      {children}
    </Button>
  );
}

function statusText(status?: string): string {
  const key = (status ?? "").toLowerCase();
  if (key.includes("progress")) return "text-[#FACC15]";
  if (key.includes("track")) return "text-[#22C55E]";
  if (key.includes("complete") || key.includes("done")) return "text-white/45";
  if (key.includes("delay") || key.includes("risk")) return "text-[#F04438]";
  if (key.includes("hold")) return "text-[#FB923C]";
  return "text-white/45";
}

function StatusSelect({ status, onChange }: { status?: string; onChange: (status: string) => void }) {
  const value = STATUS_OPTIONS.find((o) => o.toLowerCase() === (status ?? "").toLowerCase()) ?? "";
  const items = useMemo(() => [...STATUS_OPTIONS], []);
  const { open, setOpen, rootRef, activeIndex, setActiveIndex, onKeyDown } =
    useDropdown(items, value, onChange);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const PANEL_W = 176;

  const toggle = () => {
    if (open) { setOpen(false); return; }
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      const left = Math.max(8, Math.min(r.right - PANEL_W, window.innerWidth - PANEL_W - 8));
      setPos({ top: r.bottom + 4, left });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, setOpen]);

  return (
    <div ref={rootRef} className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Set status"
        onClick={toggle}
        onKeyDown={onKeyDown}
        className={`inline-flex items-center gap-1.5 rounded-sm py-0.5 text-[12.5px] font-medium transition-opacity hover:opacity-75 cursor-pointer ${statusText(value)}`}
      >
        <span className="size-1 shrink-0 rounded-full bg-current" />
        <span className="whitespace-nowrap">{value || "Set status"}</span>
      </button>

      {open && pos && (
        <ul
          role="listbox"
          className="fixed z-50 overflow-hidden rounded-xl border border-white/[0.09] bg-[#161514] p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
          style={{ top: pos.top, left: pos.left, width: PANEL_W }}
        >
          {items.map((opt) => {
            const isSelected = opt.toLowerCase() === value.toLowerCase();
            return (
              <li
                key={opt}
                role="option"
                aria-selected={isSelected}
                onClick={() => { onChange(opt); setOpen(false); }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                  isSelected ? "text-[#C9A24D]" : "text-white/80 hover:bg-white/[0.07]"
                }`}
              >
                <span>{opt}</span>
                {isSelected && <Check className="size-3.5 text-[#C9A24D]" strokeWidth={2.5} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function formatInr(value?: number) {
  if (value === undefined) return <Dash />;
  return `₹${value.toLocaleString("en-IN")}`;
}

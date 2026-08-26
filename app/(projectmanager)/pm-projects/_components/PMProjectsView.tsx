"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2, Loader2, Search, RotateCcw, X,
  Eye, ChevronLeft, ChevronRight, ChevronDown, Check,
  SlidersHorizontal, Activity, MapPin, IndianRupee, Wallet, User, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchMyProjects, updateProject, type Project } from "@/lib/projects";
import { PROJECT_STATUSES, toProjectStatus } from "@/lib/project-status";
import { useProjectsAccess } from "@/lib/client/use-projects-access";
import { PERMISSIONS, hasPermission, type ProjectAccess } from "@/lib/permissions";

const PAGE_SIZE = 8;

// Progress-filter option label -> inclusive [min, max] percent range.
const PROGRESS_RANGES: Record<string, [number, number]> = {
  "0–25%": [0, 25],
  "26–50%": [26, 50],
  "51–75%": [51, 75],
  "76–100%": [76, 100],
};
const PROGRESS_OPTIONS = Object.keys(PROGRESS_RANGES);

// The backend's enum is the authority — anything else is a 400.
const STATUS_OPTIONS = PROJECT_STATUSES;

// GET /projects/mine. No org selector, create or delete — not the PM's to use.
export default function PMProjectsView({ orgName }: { orgName: string }) {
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
      if (active) { setProjects(list); setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  // Per-project permissions from /projects/:id/me — /projects/mine says which
  // projects, not what may be done on each. The status dropdown is a real write,
  // so it gates on project:edit rather than on being a PM.
  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const { accessById } = useProjectsAccess(projectIds);

  // Optimistic, rolling back on failure. Carries the name so the row is clear.
  const [statusError, setStatusError] = useState<{ name: string; message: string } | null>(null);
  const handleStatusChange = useCallback(async (projectId: string, status: string) => {
    const next = toProjectStatus(status);
    if (!next) return;
    const project = projects.find((p) => p.id === projectId);
    const previous = project?.status;
    setStatusError(null);
    setProjects((rows) => rows.map((p) => (p.id === projectId ? { ...p, status: next } : p)));
    try {
      await updateProject(projectId, { status: next });
    } catch (e: unknown) {
      setProjects((rows) => rows.map((p) => (p.id === projectId ? { ...p, status: previous } : p)));
      setStatusError({
        name: project?.name ?? projectId,
        message: e instanceof Error ? e.message : "Couldn't update the status.",
      });
    }
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const range = PROGRESS_RANGES[progressFilter];
    const status = statusFilter.toLowerCase();
    return projects.filter((p) => {
      // Status is searchable, so "delayed" narrows without the dropdown.
      const matchesQuery =
        !q || [p.name, p.customerName, p.location, p.status].some((v) => v?.toLowerCase().includes(q));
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
          {/* List / Grid toggle — one dark pill; the active view is a gold inner pill. */}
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

      {/* z-30 keeps this above the table card so the filter dropdowns overlay it. */}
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

      {/* Say why the pill reverted, or it reads as a missed click. */}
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

          {/* Fixed height so the card doesn't resize on a short page. */}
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
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.07] bg-[#111010] py-20 text-sm text-white/45">
              <Loader2 className="size-4 animate-spin" /> Loading projects…
            </div>
          ) : pageRows.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.07] bg-[#111010] py-20 text-center text-sm text-white/45">
              {query || progressFilter || statusFilter
                ? "No projects match your filters."
                : "You have no projects assigned yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageRows.map((p) => (
                <ProjectCard key={p.id} p={p} orgName={orgName} />
              ))}
            </div>
          )}
        </section>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <PagerButton disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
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
        <PagerButton disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
          <ChevronRight className="size-5" />
        </PagerButton>
      </div>
    </div>
  );
}

function Row({
  p,
  index,
  access,
  onStatusChange,
}: {
  p: Project;
  index: number;
  access?: ProjectAccess;
  onStatusChange: (id: string, status: string) => void;
}) {
  const router = useRouter();
  // Appearing in /projects/mine already means this PM is assigned here, so the
  // detail page is always reachable. Only the status write needs /me, and it
  // gates closed while access is still loading or /me refused.
  const canEdit = hasPermission(access, PERMISSIONS.projectEdit);
  // Stripe sits on the cells: border-separate ignores a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  const href = `/pm-projects/${encodeURIComponent(p.id)}`;

  // Double-click opens, so a single click can still select text.
  const openRow = (e: React.MouseEvent<HTMLTableRowElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    window.getSelection()?.removeAllRanges();
    router.push(href);
  };

  return (
    <tr
      className="group cursor-pointer text-[12.5px]"
      onDoubleClick={openRow}
      title={`Double-click to open ${p.name}`}
    >
      <Td className={`${cell} pl-5`}>
        {/* A real link, not an onClick: middle-click and open-in-new-tab work. */}
        <Link href={href} className="font-medium text-white! underline-offset-2 hover:underline">
          {p.name}
        </Link>
      </Td>
      <Td className={`${cell} text-white/80`}>{p.customerName ?? "—"}</Td>
      {/* title on the span, not the Td — that wrapper only forwards className. */}
      <Td className={`${cell} text-white/70`}>
        <span className="block max-w-[180px] truncate" title={p.location ?? undefined}>
          {p.location ?? "—"}
        </span>
      </Td>
      <Td className={cell}><ProgressBar value={p.progressPercent} /></Td>
      <Td className={`${cell} font-semibold text-[#F97316]`}>{formatInr(p.amountPaidInr)}</Td>
      <Td className={`${cell} text-white`}>{formatInr(p.totalBudgetInr)}</Td>
      <Td className={cell}>
        {canEdit ? (
          <StatusSelect status={p.status} onChange={(s) => onStatusChange(p.id, s)} />
        ) : (
          <span className="text-white/70">{p.status ?? "—"}</span>
        )}
      </Td>
      <Td className={`${cell} pr-5 text-center`}>
        {/* Gated on this project's /me. Deleting isn't in the PM set at all. */}
        <div className="flex items-center justify-center">
          <Link
            href={href}
            aria-label={`View ${p.name}`}
            title="View project"
            className="p-1 cursor-pointer"
          >
            <Eye className="size-4 text-purple-500" strokeWidth={2.25} />
          </Link>
        </div>
      </Td>
    </tr>
  );
}

// Inline progress meter: colour tracks completion, matching the design's rails.
function ProgressBar({ value }: { value?: number }) {
  if (value === undefined) return <Dash />;
  const color = value >= 80 ? "bg-[#22C55E]" : value >= 50 ? "bg-[#F97316]" : "bg-[#EF4444]";
  const text = value >= 80 ? "text-[#22C55E]" : value >= 50 ? "text-[#F97316]" : "text-[#EF4444]";
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-[70px] shrink-0 overflow-hidden rounded-full bg-white/[0.09]">
        <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <span className={`text-[11px] font-semibold tabular-nums ${text}`}>{value}%</span>
    </span>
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

// Checklist glyph for List View: gold ticks paired with rule lines.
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

// Rounded 3x3 grid glyph for Grid View.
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

// Rounded square enclosing a tick — the Assigned Projects tile glyph.
function ChecklistBoxIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <rect x="2.5" y="2.5" width="15" height="15" rx="4.5" />
      <path d="M6.5 10L8.75 12.25L13.5 7.5" />
    </svg>
  );
}

// Grid-view tile: the same data as a table row, laid out as a card.
function ProjectCard({ p, orgName }: { p: Project; orgName: string }) {
  const router = useRouter();
  const href = `/pm-projects/${encodeURIComponent(p.id)}`;

  // Double-click to open; closest() lets interactive children keep their clicks.
  const openCard = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    window.getSelection()?.removeAllRanges();
    router.push(href);
  };

  return (
    <article
      onDoubleClick={openCard}
      title={`Double-click to open ${p.name}`}
      className="flex cursor-pointer flex-col gap-3.5 rounded-2xl border border-white/[0.07] bg-[#141312] p-4 transition-colors hover:border-[#C9A24D]/60 hover:shadow-[0_0_18px_-4px_rgba(201,162,77,0.35)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[13.5px] font-bold text-white!">
            <Link href={href} className="text-white! underline-offset-2 hover:underline">
              {p.name}
            </Link>
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-white/50">
            <span className="inline-flex items-center gap-1">
              <Building2 className="size-3 text-[#C9A24D]" strokeWidth={1.75} />
              <span className="truncate">{orgName}</span>
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
              <span className="truncate" title={p.location ?? undefined}>{p.location ?? "—"}</span>
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${statusText(p.status)}`}>
            <span className="size-1 shrink-0 rounded-full bg-current" />
            <span className="whitespace-nowrap">{p.status || "—"}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <CardStat icon={<Activity className="size-3.5" />} label="Progress">
          <ProgressBar value={p.progressPercent} />
        </CardStat>
        <CardStat icon={<User className="size-3.5" />} label="Customer name">
          <span className="text-[12px] font-semibold text-white">{p.customerName ?? "—"}</span>
        </CardStat>
        <CardStat icon={<Wallet className="size-3.5" />} label="Amount Paid">
          <span className="text-[12px] font-semibold text-[#F97316]">{formatInr(p.amountPaidInr)}</span>
        </CardStat>
        <CardStat icon={<IndianRupee className="size-3.5" />} label="Total budget">
          <span className="text-[12px] font-bold text-white">{formatInr(p.totalBudgetInr)}</span>
        </CardStat>
      </div>
    </article>
  );
}

function CardStat({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.05] bg-[#191817] px-3 py-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-[#C9A24D]">{icon}</span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[10.5px] text-white/50">{label}</span>
        <span className="mt-0.5 block truncate">{children}</span>
      </span>
    </div>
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

// Replaces the native select to follow the dark theme; "" clears the filter.
function FilterSelect({
  icon, value, onChange, placeholder, options,
}: {
  icon: React.ReactNode; value: string; onChange: (v: string) => void;
  placeholder: string; options: string[];
}) {
  const active = value !== "";
  const items = useMemo(() => ["", ...options], [options]);
  const { open, setOpen, rootRef, activeIndex, setActiveIndex, onKeyDown, panelRef } =
    useDropdown(items, value, (v) => onChange(v));

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={placeholder}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        className={`flex h-11 items-center gap-2.5 rounded-full border bg-[#161514] pl-4 pr-3.5 transition-colors cursor-pointer ${
          active ? "border-[#C9A24D]/45" : "border-white/[0.09] hover:border-white/20"
        }`}
      >
        <span className={active ? "text-[#C9A24D]" : "text-white/70"}>{icon}</span>
        <span className={`text-[12.5px] font-semibold whitespace-nowrap ${active ? "text-white" : "text-white/70"}`}>
          {active ? value : placeholder}
        </span>
        <ChevronDown className={`size-3.5 shrink-0 text-white/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={panelRef}
          role="listbox"
          aria-label={placeholder}
          className="absolute left-0 top-[calc(100%+6px)] z-[80] min-w-[180px] overflow-hidden rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]"
        >
          {items.map((opt, i) => (
            <DropdownOption
              key={opt || "__all"}
              label={opt || placeholder}
              muted={opt === ""}
              selected={opt === value}
              highlighted={i === activeIndex}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => { onChange(opt); setOpen(false); }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

// Shared dropdown behaviour: outside-click/Escape dismiss and keyboard nav.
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

  // Highlight the current selection each time the panel opens.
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

function DropdownOption({
  label, selected, highlighted, muted = false, onClick, onMouseEnter,
}: {
  label: string; selected: boolean; highlighted: boolean; muted?: boolean;
  onClick: () => void; onMouseEnter: () => void;
}) {
  return (
    <li
      role="option"
      aria-selected={selected}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-colors ${
        selected ? "text-[#C9A24D]" : muted ? "text-white/45" : "text-white/80"
      } ${highlighted ? "bg-white/[0.07]" : ""}`}
    >
      <span className="truncate">{label}</span>
      {selected && <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />}
    </li>
  );
}

// Background on the cells, not <thead> — border-separate ignores the latter.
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

// Text-only colour for the inline row status (no pill background or ring).
function statusText(status?: string): string {
  const key = (status ?? "").toLowerCase();
  if (key.includes("progress")) return "text-[#FACC15]";
  if (key.includes("track")) return "text-[#22C55E]";
  if (key.includes("complete") || key.includes("done")) return "text-white/45";
  if (key.includes("delay") || key.includes("risk")) return "text-[#F04438]";
  if (key.includes("hold")) return "text-[#FB923C]";
  return "text-white/45";
}

function statusStyles(status?: string): string {
  const key = (status ?? "").toLowerCase();
  if (key.includes("progress")) return "text-[#FACC15] bg-[#FACC15]/10 ring-[#FACC15]/25";
  if (key.includes("track")) return "text-[#22C55E] bg-[#22C55E]/10 ring-[#22C55E]/25";
  if (key.includes("complete") || key.includes("done")) return "text-[#94A3B8] bg-white/[0.06] ring-white/[0.12]";
  if (key.includes("delay") || key.includes("risk")) return "text-[#F04438] bg-[#F04438]/10 ring-[#F04438]/25";
  if (key.includes("hold")) return "text-[#FB923C] bg-[#FB923C]/10 ring-[#FB923C]/25";
  return "text-white/55 bg-white/[0.06] ring-white/[0.12]";
}

// Editable: the PM holds project:edit. Fixed-position so the table can't clip it.
function StatusSelect({ status, onChange }: { status?: string; onChange: (status: string) => void }) {
  const value = STATUS_OPTIONS.find((o) => o.toLowerCase() === (status ?? "").toLowerCase()) ?? "";
  const items = useMemo(() => [...STATUS_OPTIONS], []);
  const { open, setOpen, rootRef, activeIndex, setActiveIndex, onKeyDown } =
    useDropdown(items, value, onChange);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  // Fixed width so the right-align math below matches what actually renders.
  const PANEL_W = 176;

  const toggle = () => {
    if (open) { setOpen(false); return; }
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      // Below the trigger, right-aligned, clamped to the viewport.
      const left = Math.max(8, Math.min(r.right - PANEL_W, window.innerWidth - PANEL_W - 8));
      setPos({ top: r.bottom + 4, left });
    }
    setOpen(true);
  };

  // Anchored to viewport coords, so any scroll/resize invalidates the position.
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
          aria-label="Set status"
          style={{ top: pos.top, left: pos.left, width: PANEL_W }}
          className="fixed z-[90] overflow-hidden rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]"
        >
          {items.map((opt, i) => (
            <StatusOption
              key={opt}
              label={opt}
              selected={opt === value}
              highlighted={i === activeIndex}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => { onChange(opt); setOpen(false); }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

// Dot matches the pill palette, so the option reads like the row will.
function StatusOption({
  label, selected, highlighted, onClick, onMouseEnter,
}: {
  label: string; selected: boolean; highlighted: boolean;
  onClick: () => void; onMouseEnter: () => void;
}) {
  return (
    <li
      role="option"
      aria-selected={selected}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-colors ${
        highlighted ? "bg-white/[0.07]" : ""
      } ${selected ? "text-white" : "text-white/75"}`}
    >
      <span className={`grid size-3.5 shrink-0 place-items-center rounded-full ${statusStyles(label)}`}>
        <span className="size-1.5 rounded-full bg-current" />
      </span>
      <span className="flex-1 truncate">{label}</span>
      {selected && <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />}
    </li>
  );
}

function formatInr(n?: number) {
  if (n === undefined) return <Dash />;
  return `₹${n.toLocaleString("en-IN")}`;
}

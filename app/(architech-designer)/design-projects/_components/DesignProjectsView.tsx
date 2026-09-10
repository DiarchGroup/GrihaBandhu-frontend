"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2, Search, RotateCcw, Eye, ChevronLeft, ChevronRight, X,
  Activity, SlidersHorizontal, MapPin, FileStack, Upload, User, CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchMyProjects, type Project } from "@/lib/projects";
import { PROJECT_STATUSES } from "@/lib/project-status";
import { isDemoProject } from "@/lib/demo";
import { useProjectsAccess } from "@/lib/client/use-projects-access";
import { PERMISSIONS, hasPermission, type ProjectAccess } from "@/lib/permissions";
import { formatDate, formatTimestamp } from "@/lib/format-timestamp";
import { FilterSelect } from "@/components/ui/filter-select";

const PAGE_SIZE = 8;

// Progress-filter option label -> inclusive [min, max] percent range.
const PROGRESS_RANGES: Record<string, [number, number]> = {
  "0–25%": [0, 25],
  "26–50%": [26, 50],
  "51–75%": [51, 75],
  "76–100%": [76, 100],
};
const PROGRESS_OPTIONS = Object.keys(PROGRESS_RANGES);

// GET /projects/mine, read-only. An architect has no create, edit or delete —
// their only write is a drawing revision, which lives on the detail page.
export default function DesignProjectsView() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [progressFilter, setProgressFilter] = useState("");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"list" | "grid">("list");

  useEffect(() => {
    let active = true;
    void fetchMyProjects()
      .then((list) => { if (active) setProjects(list); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // /projects/mine says which projects; /me says what may be done on each.
  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const { accessById } = useProjectsAccess(projectIds);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const range = progressFilter ? PROGRESS_RANGES[progressFilter] : null;

    return projects.filter((p) => {
      if (q && ![p.name, p.customerName, p.location, p.status].some((v) => v?.toLowerCase().includes(q))) {
        return false;
      }
      if (statusFilter && (p.status ?? "").toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (range) {
        // A project with no reported percentage can't satisfy a range filter.
        if (p.progressPercent === undefined) return false;
        if (p.progressPercent < range[0] || p.progressPercent > range[1]) return false;
      }
      return true;
    });
  }, [projects, query, statusFilter, progressFilter]);

  const totalProjects = projects.length;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const hasFilters = Boolean(query || statusFilter || progressFilter);

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("");
    setProgressFilter("");
    setPage(1);
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:py-5">
        <div className="min-w-0">
          <h1 className="font-[Canela,serif] text-[26px] lg:text-[30px] font-bold tracking-tight text-white! leading-none">
            Drawings
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400 font-medium">
            Architect/Designer — every project assigned to you
          </p>
        </div>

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

      {/* z-30 keeps this above the content so the filter dropdowns overlay it. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <div className="flex items-center gap-2">
          <FilterSelect
            icon={<SlidersHorizontal className="size-3.5" strokeWidth={1.75} />}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            placeholder="Status"
            options={PROJECT_STATUSES}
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
          onClick={resetFilters}
          disabled={!hasFilters}
          className="h-11 shrink-0 gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] hover:bg-[#F04438]/10 hover:text-[#F04438] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.07] bg-[#111010] py-20 text-sm text-white/45">
          <Loader2 className="size-4 animate-spin" /> Loading projects…
        </div>
      ) : pageRows.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111010] py-20 text-center text-sm text-white/45">
          {hasFilters ? "No projects match your filters." : "You have no projects assigned yet."}
        </div>
      ) : view === "list" ? (
        <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
          <header className="px-2 pb-4">
            <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Projects You Design</h2>
          </header>

          <div className="no-scrollbar overflow-x-auto">
            {/* No budget or paid columns: payment:view is not in this role's set. */}
            <table className="w-full min-w-[820px] text-left border-separate border-spacing-y-2">
              <thead>
                <tr className="bg-[#191817] text-[#C9A24D] text-xs sm:text-sm font-semibold rounded-2xl">
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 pl-6 rounded-l-2xl font-semibold">Project</th>
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 px-4 font-semibold">Customer name</th>
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 px-4 font-semibold">Location</th>
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 px-4 font-semibold">Progress</th>
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 px-4 font-semibold">Last update</th>
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 px-4 font-semibold">Status</th>
                  <th className="sticky top-0 z-10 bg-[#191817] py-4 px-4 text-center rounded-r-2xl font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/40">
                {pageRows.map((p, idx) => (
                  <Row
                    key={p.id}
                    p={p}
                    rowIndex={idx}
                    access={accessById[p.id]}
                    onOpen={() => router.push(`/design-projects/${encodeURIComponent(p.id)}`)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pageRows.map((p) => (
            <ProjectCard key={p.id} p={p} />
          ))}
        </div>
      )}

      {/* Pager sits outside the card, so the bordered panel ends with the content. */}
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
                className={`grid size-9 shrink-0 place-items-center rounded-full bg-[#1A1A1D] text-[13px] font-semibold transition-colors cursor-pointer ${
                  n === page ? "text-white" : "text-zinc-400 hover:bg-white/[0.08] hover:text-white"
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
    </div>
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

// Grid tile. Carries the same fields as a list row minus the budget figures,
// which this role has no payment:view for.
function ProjectCard({ p }: { p: Project }) {
  const router = useRouter();
  const href = `/design-projects/${encodeURIComponent(p.id)}`;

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
          <p className="mt-1 flex min-w-0 items-center gap-1 text-[11px] text-white/50">
            <MapPin className="size-3 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
            <span className="truncate" title={p.location ?? undefined}>{p.location ?? "—"}</span>
          </p>
        </div>
        <StatusPill status={p.status} />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <CardStat icon={<Activity className="size-3.5" />} label="Progress">
          <ProgressInline value={p.progressPercent} />
        </CardStat>
        <CardStat icon={<User className="size-3.5" />} label="Customer name">
          <span className="text-[12px] font-semibold text-white truncate block">{p.customerName ?? "—"}</span>
        </CardStat>
        <CardStat icon={<CalendarDays className="size-3.5" />} label="Days left">
          <span className="text-[12px] font-semibold text-white tabular-nums">
            {p.daysRemaining !== undefined ? p.daysRemaining : "—"}
          </span>
        </CardStat>
        <CardStat icon={<FileStack className="size-3.5" />} label="Last update">
          <span className="text-[12px] font-semibold text-white" title={formatTimestamp(p.lastUpdatedAt) ?? undefined}>
            {formatDate(p.lastUpdatedAt) ?? "—"}
          </span>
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
        {children}
      </span>
    </div>
  );
}

// Compact bar + percent, for the grid tile where a full-width bar won't fit.
function ProgressInline({ value }: { value?: number }) {
  const has = value !== undefined;
  const bar = !has ? "bg-zinc-700"
    : value >= 80 ? "bg-[#16A34A]" : value >= 50 ? "bg-[#EA580C]" : "bg-[#DC2626]";
  const text = !has ? "text-zinc-500"
    : value >= 80 ? "text-[#16A34A]" : value >= 50 ? "text-[#EA580C]" : "text-[#DC2626]";
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-zinc-800">
        <span
          className={`block h-full rounded-full ${bar}`}
          style={{ width: has ? `${Math.min(100, Math.max(0, value))}%` : "0%" }}
        />
      </span>
      <span className={`text-[11px] font-semibold tabular-nums ${text}`}>
        {has ? `${Math.round(value)}%` : "—"}
      </span>
    </span>
  );
}

function Row({
  p,
  rowIndex = 0,
  access,
  onOpen,
}: {
  p: Project;
  rowIndex?: number;
  access?: ProjectAccess;
  onOpen?: () => void;
}) {
  // Gated per-project on /me; closed while access loads or /me refused.
  const canDrawings = hasPermission(access, PERMISSIONS.drawingView);
  const canUpload = hasPermission(access, PERMISSIONS.drawingUploadRevision);

  const progressVal = p.progressPercent;
  const hasProgress = progressVal !== undefined;
  const progressColor = !hasProgress ? "bg-zinc-700"
    : progressVal >= 80 ? "bg-[#16A34A]" : progressVal >= 50 ? "bg-[#EA580C]" : "bg-[#DC2626]";
  const progressTextColor = !hasProgress ? "text-zinc-500"
    : progressVal >= 80 ? "text-[#16A34A]" : progressVal >= 50 ? "text-[#EA580C]" : "text-[#DC2626]";

  // Double-click to open, so a single click can still select text.
  const openRow = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (!onOpen) return;
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    window.getSelection()?.removeAllRanges();
    onOpen();
  };

  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";

  return (
    <tr
      className={`text-xs sm:text-sm odd:bg-[#121214] even:bg-[#171719] hover:bg-zinc-800/30 transition-colors border-b border-zinc-800/40 ${onOpen ? "cursor-pointer" : ""}`}
      onDoubleClick={openRow}
      title={onOpen ? `Double-click to open ${p.name}` : undefined}
    >
      <Td className="pl-6 py-4">
        <div className="inline-flex items-center gap-2 flex-wrap">
          <Link
            href={`/design-projects/${encodeURIComponent(p.id)}`}
            className="font-bold text-white! underline-offset-2 hover:underline"
          >
            {p.name}
          </Link>
          {isDemo && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-[10.5px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 whitespace-nowrap">
              Demo Project
            </span>
          )}
        </div>
      </Td>
      <Td className="font-medium text-zinc-200 py-4">{p.customerName ?? <Dash />}</Td>
      <Td className="text-zinc-200 py-4">
        <span className="block max-w-[180px] truncate" title={p.location ?? undefined}>
          {p.location ?? <Dash />}
        </span>
      </Td>
      <Td className="py-4">
        <span className={`text-xs font-bold tabular-nums !font-sans ${progressTextColor}`}>
          {hasProgress ? `${Math.round(progressVal)}%` : "—"}
        </span>
      </Td>
      <Td className="text-zinc-200 py-4 whitespace-nowrap">
        {formatDate(p.lastUpdatedAt) ? (
          <span title={formatTimestamp(p.lastUpdatedAt) ?? undefined}>
            {formatDate(p.lastUpdatedAt)}
          </span>
        ) : (
          <Dash />
        )}
      </Td>
      <Td className="py-4"><StatusPill status={p.status} index={rowIndex} /></Td>
      <Td className="px-4 text-center py-4">
        <div className="flex items-center justify-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpen}
            title="View project"
            aria-label="View project"
            className="p-1 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
          >
            <Eye className="size-4" />
          </button>
          {canDrawings && (
            <Link
              href={`/design-projects/${encodeURIComponent(p.id)}?tab=floor-plans`}
              title="Floor plans"
              aria-label="Floor plans"
              className="group/dwg p-1 transition-colors cursor-pointer"
            >
              {/* Colour on the icon: global `a { color: inherit }` outranks a
                  text-* utility on the anchor itself. */}
              <FileStack className="size-4 text-[#38BDF8] group-hover/dwg:text-[#7DD3FC] transition-colors" />
            </Link>
          )}
          {canUpload && (
            <Link
              href={`/design-projects/${encodeURIComponent(p.id)}?tab=floor-plans`}
              title="Upload revision"
              aria-label="Upload revision"
              className="group/up p-1 transition-colors cursor-pointer"
            >
              <Upload className="size-4 text-[#22C55E] group-hover/up:text-[#4ADE80] transition-colors" />
            </Link>
          )}
        </div>
      </Td>
    </tr>
  );
}

function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-3 align-middle ${className}`}>{children}</td>;
}
function Dash() { return <span className="text-zinc-500">—</span>; }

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

// Windowed page list with ellipses, e.g. [1, 2, 3, …, 8].
function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const start = Math.min(Math.max(1, page - 1), pageCount - 3);
  for (let n = start; n < start + 3; n++) out.push(n);
  if (start + 3 < pageCount) out.push("…");
  out.push(pageCount);
  return out;
}

// Same palette as the admin tables, so a status reads identically in both.
function StatusPill({ status, index = 0 }: { status?: string; index?: number }) {
  const fallbackStatuses = ["Completed", "In progress", "On track", "Delayed", "On hold"];
  const s = status || fallbackStatuses[index % fallbackStatuses.length];
  const key = s.toLowerCase();

  // Checked before "progress" so "On track" can't be caught by a broader rule.
  let textColor = "text-[#FACC15]"; // In Progress
  if (key.includes("track") || key.includes("schedule")) {
    textColor = "text-[#22C55E]";
  } else if (key.includes("delay") || key.includes("abandon") || key.includes("cancel") || key.includes("risk")) {
    textColor = "text-[#F04438]";
  } else if (key.includes("complete") || key.includes("done")) {
    textColor = "text-[#94A3B8]";
  } else if (key.includes("hold") || key.includes("pause") || key.includes("pending")) {
    textColor = "text-[#FB923C]";
  }

  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-xs sm:text-sm font-normal whitespace-nowrap ${textColor}`}>
      <span className="text-[10px]">•</span>
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}

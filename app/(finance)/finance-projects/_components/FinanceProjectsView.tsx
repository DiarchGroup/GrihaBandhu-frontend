"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2, Search, RotateCcw, Eye, ChevronLeft, ChevronRight, X,
  Activity, SlidersHorizontal, MapPin, IndianRupee, Wallet, User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchMyProjects, type Project } from "@/lib/projects";
import { PROJECT_STATUSES } from "@/lib/project-status";
import { useProjectsAccess } from "@/lib/client/use-projects-access";
import { PERMISSIONS, hasPermission, type ProjectAccess } from "@/lib/permissions";
import { FilterSelect } from "@/components/ui/filter-select";
import { isDemoProject } from "@/lib/demo";

const PAGE_SIZE = 8;

const PROGRESS_RANGES: Record<string, [number, number]> = {
  "0–25%": [0, 25],
  "26–50%": [26, 50],
  "51–75%": [51, 75],
  "76–100%": [76, 100],
};
const PROGRESS_OPTIONS = Object.keys(PROGRESS_RANGES);
const STATUS_OPTIONS = PROJECT_STATUSES;

export default function FinanceProjectsView() {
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
        const pct = p.progressPercent;
        if (pct === undefined || pct < range[0] || pct > range[1]) return false;
      }
      return true;
    });
  }, [projects, query, statusFilter, progressFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const hasActiveFilters = Boolean(query || statusFilter || progressFilter);
  const clearFilters = () => {
    setQuery("");
    setStatusFilter("");
    setProgressFilter("");
    setPage(1);
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tight !text-white">
            Projects
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Manage budgets, milestones and payment tracking across all your projects
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setView("list")}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              view === "list"
                ? "bg-[#24211A] text-[#E5C158] border border-[#9A7D43]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            List
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setView("grid")}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              view === "grid"
                ? "bg-[#24211A] text-[#E5C158] border border-[#9A7D43]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Grid
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search projects…"
              className="h-11 w-full rounded-full border border-[#2B2B2E] bg-[#161618] pl-10 pr-4 text-[13px] text-white placeholder:text-zinc-500 outline-none transition-all focus:border-[#D4A345]"
            />
          </div>

          <FilterSelect
            placeholder="Status"
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            options={STATUS_OPTIONS}
            icon={<Activity className="size-3.5 text-[#C9A24D]" />}
          />

          <FilterSelect
            placeholder="Progress"
            value={progressFilter}
            onChange={(v) => { setProgressFilter(v); setPage(1); }}
            options={PROGRESS_OPTIONS}
            icon={<SlidersHorizontal className="size-3.5 text-[#C9A24D]" />}
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-400 hover:text-white rounded-full bg-zinc-800/60 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3 text-red-400" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {view === "list" ? (
        <section className="flex flex-col rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-5 sm:p-7 shadow-[0_0_40px_rgba(201,146,59,0.22)] gap-6 relative overflow-hidden">
          <div className="no-scrollbar overflow-x-auto">
            <table className="w-full min-w-[950px] text-left border-separate border-spacing-y-2">
              <thead>
                <tr className="bg-[#202023] text-[#C9A24D] text-xs sm:text-sm font-semibold rounded-2xl">
                  <th className="sticky top-0 z-10 bg-[#202023] py-4 pl-6 rounded-l-2xl font-semibold">Project</th>
                  <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Customer</th>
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
                    {hasActiveFilters ? "No projects match your filters." : "No projects assigned yet."}
                  </td></tr>
                ) : (
                  pageRows.map((p, idx) => (
                    <TableRow
                      key={p.id}
                      p={p}
                      rowIndex={idx}
                      access={accessById[p.id]}
                      onOpen={() => router.push(`/finance-projects/${encodeURIComponent(p.id)}`)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-16 text-center text-zinc-400">
              <span className="inline-flex items-center gap-2"><Loader2 className="size-5 animate-spin text-[#D4A345]" /> Loading projects…</span>
            </div>
          ) : pageRows.length === 0 ? (
            <div className="col-span-full py-16 text-center text-zinc-400">
              {hasActiveFilters ? "No projects match your filters." : "No projects assigned yet."}
            </div>
          ) : (
            pageRows.map((p) => (
              <GridCard
                key={p.id}
                p={p}
                access={accessById[p.id]}
                onOpen={() => router.push(`/finance-projects/${encodeURIComponent(p.id)}`)}
              />
            ))
          )}
        </div>
      )}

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

function TableRow({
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
  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";
  const progressVal = p.progressPercent;
  const hasProgress = progressVal !== undefined;
  const progressTextColor = !hasProgress ? "text-zinc-500"
    : progressVal >= 80 ? "text-[#16A34A]" : progressVal >= 50 ? "text-[#EA580C]" : "text-[#DC2626]";

  return (
    <tr
      className="text-xs sm:text-sm odd:bg-[#121214] even:bg-[#171719] hover:bg-zinc-800/30 transition-colors border-b border-zinc-800/40 cursor-pointer"
      onDoubleClick={onOpen}
    >
      <td className="pl-6 py-4">
        <div className="inline-flex items-center gap-2 flex-wrap">
          <Link
            href={`/finance-projects/${encodeURIComponent(p.id)}`}
            className="font-bold text-white! hover:underline capitalize"
          >
            {p.name ? p.name.replace(/\b[a-z]/g, (l) => l.toUpperCase()) : ""}
          </Link>
          {isDemo && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-[10.5px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 whitespace-nowrap">
              Demo Project
            </span>
          )}
        </div>
      </td>
      <td className="text-zinc-200 py-4 capitalize font-medium">
        {p.customerName || "—"}
      </td>
      <td className="text-zinc-300 py-4 capitalize">
        <span className="block max-w-[160px] truncate" title={p.location ?? undefined}>
          {p.location || "—"}
        </span>
      </td>
      <td className="py-4">
        <span className={`text-xs font-bold tabular-nums ${progressTextColor}`}>
          {hasProgress ? `${Math.round(progressVal)}%` : "—"}
        </span>
      </td>
      <td className="text-white font-extrabold py-4">
        {p.totalBudgetInr !== undefined ? `₹${p.totalBudgetInr.toLocaleString("en-IN")}` : "—"}
      </td>
      <td className="text-white font-extrabold py-4">
        {p.amountPaidInr !== undefined ? `₹${p.amountPaidInr.toLocaleString("en-IN")}` : "—"}
      </td>
      <td className="py-4">
        <StatusBadge status={p.status} index={rowIndex} />
      </td>
      <td className="px-4 text-center py-4">
        <button
          type="button"
          onClick={onOpen}
          title="Open project details"
          className="p-1.5 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
        >
          <Eye className="size-4" />
        </button>
      </td>
    </tr>
  );
}

function GridCard({
  p,
  access,
  onOpen,
}: {
  p: Project;
  access?: ProjectAccess;
  onOpen?: () => void;
}) {
  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";
  const progressVal = p.progressPercent ?? 0;

  return (
    <div
      onClick={onOpen}
      className="rounded-2xl border border-zinc-800 bg-[#121214] p-5 flex flex-col justify-between gap-4 hover:border-[#C9A24D]/60 transition-all cursor-pointer shadow-sm hover:shadow-[0_0_25px_rgba(201,162,77,0.15)] group"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-white group-hover:text-[#E5C158] transition-colors">
            {p.name}
          </h3>
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${isDemo ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400"}`}>
            {isDemo ? "Demo" : "Regular"}
          </span>
        </div>

        {p.customerName && (
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <User className="size-3.5 text-zinc-500" />
            <span className="capitalize">{p.customerName}</span>
          </div>
        )}

        {p.location && (
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <MapPin className="size-3.5 text-zinc-500" />
            <span className="capitalize truncate">{p.location}</span>
          </div>
        )}
      </div>

      <div className="border-t border-zinc-800/80 pt-3 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-400">Progress</span>
          <span className="text-white font-bold">{p.progressPercent !== undefined ? `${Math.round(p.progressPercent)}%` : "—"}</span>
        </div>

        <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-[#C9923B] to-[#E5C158] h-full rounded-full transition-all"
            style={{ width: `${Math.min(100, Math.max(0, progressVal))}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="bg-[#18181A] p-2 rounded-xl border border-zinc-800/60">
            <span className="block text-[10px] text-zinc-500">Total Budget</span>
            <span className="font-extrabold text-white">
              {p.totalBudgetInr !== undefined ? `₹${p.totalBudgetInr.toLocaleString("en-IN")}` : "—"}
            </span>
          </div>
          <div className="bg-[#18181A] p-2 rounded-xl border border-zinc-800/60">
            <span className="block text-[10px] text-zinc-500">Amount Paid</span>
            <span className="font-extrabold text-emerald-400">
              {p.amountPaidInr !== undefined ? `₹${p.amountPaidInr.toLocaleString("en-IN")}` : "—"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status, index = 0 }: { status?: string; index?: number }) {
  const fallbackStatuses = ["Completed", "In progress", "On track", "Delayed", "On hold"];
  const s = status || fallbackStatuses[index % fallbackStatuses.length];
  const key = s.toLowerCase();

  let textColor = "text-[#FACC15]";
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
    <span className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-normal whitespace-nowrap ${textColor}`}>
      <span className="text-[10px]">•</span>
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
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

function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const start = Math.min(Math.max(1, page - 1), pageCount - 3);
  for (let n = start; n < start + 3; n++) out.push(n);
  if (start + 3 < pageCount) out.push("…");
  out.push(pageCount);
  return out;
}

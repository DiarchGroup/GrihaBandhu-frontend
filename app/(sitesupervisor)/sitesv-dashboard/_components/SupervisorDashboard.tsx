"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, ChevronLeft, ChevronRight, Eye, Camera, FileStack, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchMyProjects, type Project } from "@/lib/projects";
import { useProjectsAccess } from "@/lib/client/use-projects-access";
import { PERMISSIONS, hasPermission, type ProjectAccess } from "@/lib/permissions";
import { formatDate, formatTimestamp } from "@/lib/format-timestamp";

const PAGE_SIZE = 8;

// Shared placement; per-image sizes below, since the ratios differ widely.
const METRIC_ART =
  "pointer-events-none select-none hidden sm:block object-contain object-bottom absolute bottom-0 right-3 " +
  "opacity-95 transition-transform group-hover:scale-105";

// key -> size class, keyed to each image's ratio (noted alongside).
const METRIC_ART_SIZE = {
  sites: "h-[76px] w-[66px]",      // 0.87 — folder stack
  active: "h-[72px] w-[76px]",     // 1.06 — bar chart
  attention: "h-[64px] w-[90px]",  // 1.40 — widest; height-capped so it fits
  progress: "h-[80px] w-[57px]",   // 0.71 — tallest; width-capped
} as const;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function isDelayed(p: Project) {
  const s = (p.status ?? "").toLowerCase();
  return s.includes("delay") || s.includes("risk") || s.includes("hold");
}

function isInProgress(p: Project) {
  return (p.status ?? "").toLowerCase().includes("progress");
}

// "Logged today" can't be derived from the project list — lastUpdatedAt covers
// any edit, not this supervisor's log — so the card counts sites awaiting an
// update instead: no timestamp, or one older than today.
function needsLogToday(p: Project) {
  // Same normalisation as format-timestamp: a raw new Date() rejects the
  // backend's space-separated Postgres stamps in Safari.
  const stamp = formatDate(p.lastUpdatedAt);
  if (!stamp) return true;
  return stamp !== formatDate(new Date().toISOString());
}

export default function SupervisorDashboard({ supervisorName }: { supervisorName: string }) {
  const router = useRouter();

  // /projects/mine, not /projects: only the sites this supervisor is on.
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    void fetchMyProjects()
      .then((list) => { if (active) setProjects(list); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // Per-project permissions: /projects/mine says which sites, /me says what this
  // supervisor may do on each. A supervisor's set varies by site, so the row
  // actions gate on it rather than assuming the whole role everywhere.
  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const { accessById } = useProjectsAccess(projectIds);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      [p.name, p.customerName, p.location, p.status].some((v) => v?.toLowerCase().includes(q))
    );
  }, [projects, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const active = projects.filter(isInProgress).length;
  const needsAttention = projects.filter(isDelayed).length;
  const awaitingLog = projects.filter(needsLogToday).length;

  // Only projects reporting a percentage; unknowns as 0 would understate it.
  const avgProgress = useMemo(() => {
    const known = projects.filter((p) => p.progressPercent !== undefined);
    if (known.length === 0) return null;
    const sum = known.reduce((acc, p) => acc + (p.progressPercent ?? 0), 0);
    return Math.round(sum / known.length);
  }, [projects]);


  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tight !text-white">
          Dashboard
        </h1>
        {/* A supervisor neither creates nor edits projects — view all, only. */}
        <Button
          asChild
          className="whitespace-nowrap bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] hover:brightness-110 text-white font-bold text-xs sm:text-sm md:text-base px-4 py-2 sm:px-6 sm:py-3 rounded-full cursor-pointer transition-all shadow-[0_4px_20px_rgba(200,149,60,0.35)] border border-[#F5C77E]/40"
        >
          <Link href="/sitesv-sites">View all sites</Link>
        </Button>
      </div>

      <div className="rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-6 sm:p-8 flex flex-col gap-6 shadow-[0_0_40px_rgba(201,146,59,0.22)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-[#C9A24D]/15 blur-3xl pointer-events-none rounded-full" />

        <div className="relative z-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-white font-serif font-bold">{getGreeting()}, </span>
            <span className="text-[#E5C158] font-serif font-bold">{supervisorName}</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 font-medium">
            Site Supervisor — here&apos;s what&apos;s happening across your sites
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Assigned Sites</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {loading ? "—" : String(projects.length)}
              </span>
              <img
                src="/admin/dash-projects-created.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.sites}`}
              />
            </div>
          </div>

          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Active Sites</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {loading ? "—" : String(active)}
              </span>
              <img
                src="/admin/dash-in-progress.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.active}`}
              />
            </div>
          </div>

          {/* The supervisor's own queue: sites with no update logged today. */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Awaiting Update</span>
            <div className="flex items-end justify-between relative z-10">
              <div className="min-w-0">
                <span className={`block text-3xl font-extrabold leading-none ${awaitingLog > 0 ? "text-[#FB923C]" : "text-[#E5C158]"}`}>
                  {loading ? "—" : String(awaitingLog)}
                </span>
                <span className="block text-[11px] font-medium text-zinc-500">
                  No log today
                </span>
              </div>
              <img
                src="/admin/doc-pending.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.attention}`}
              />
            </div>
          </div>

          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Average Progress</span>
            <div className="flex items-end justify-between relative z-10">
              <div className="min-w-0">
                <span className="block text-3xl font-extrabold leading-none text-[#E5C158]">
                  {loading || avgProgress === null ? "—" : `${avgProgress}%`}
                </span>
                <span className="block text-[11px] font-medium text-zinc-500">
                  {needsAttention > 0 ? `${needsAttention} delayed or on hold` : "Across your sites"}
                </span>
              </div>
              <img
                src="/admin/doc-approved.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.progress}`}
              />
            </div>
          </div>
        </div>
      </div>

      <section className="flex flex-col rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-5 sm:p-7 shadow-[0_0_40px_rgba(201,146,59,0.22)] gap-6 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold !text-white">
            Your Sites
          </h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-[448px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search sites by name, customer, location or status…"
                className="h-12 w-full rounded-full border border-[#2B2B2E] bg-[#161618] pl-11 pr-4 text-[13px] text-white placeholder:text-zinc-500 outline-none shadow-sm transition-all focus:border-[#D4A345]"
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

        <div className="no-scrollbar overflow-x-auto">
          {/* No budget or paid columns: payment:view is not in the supervisor set. */}
          <table className="w-full min-w-[860px] text-left border-separate border-spacing-y-2">
            <thead>
              <tr className="bg-[#202023] text-[#C9A24D] text-xs sm:text-sm font-semibold rounded-2xl">
                <th className="sticky top-0 z-10 bg-[#202023] py-4 pl-6 rounded-l-2xl font-semibold">Site</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Customer name</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Location</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Progress</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Days on site</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Last update</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Status</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 text-center rounded-r-2xl font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr><td colSpan={8} className="py-14 text-center text-sm text-zinc-400">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin text-[#D4A345]" /> Loading sites…</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={8} className="py-14 text-center text-sm text-zinc-400">
                  {query ? "No sites match your search." : "You have no sites assigned yet."}
                </td></tr>
              ) : (
                pageRows.map((p, idx) => (
                  <Row
                    key={p.id}
                    p={p}
                    rowIndex={idx}
                    access={accessById[p.id]}
                    onOpen={() => router.push(`/sitesv-sites/${encodeURIComponent(p.id)}`)}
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
            ? "No sites"
            : `Showing ${pageStart + 1} to ${Math.min(pageStart + PAGE_SIZE, filtered.length)} of ${filtered.length} sites`}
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
  // Appearing in /projects/mine already means this supervisor is on the site, so
  // the detail page is always reachable. The rest gate on /me and stay closed
  // while access is loading or /me refused.
  const canCamera = hasPermission(access, PERMISSIONS.cameraView);
  const canDrawings = hasPermission(access, PERMISSIONS.drawingView);
  const canLog = hasPermission(access, PERMISSIONS.logCreate);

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

  return (
    <tr
      className={`text-xs sm:text-sm odd:bg-[#121214] even:bg-[#171719] hover:bg-zinc-800/30 transition-colors border-b border-zinc-800/40 ${onOpen ? "cursor-pointer" : ""}`}
      onDoubleClick={openRow}
      title={onOpen ? `Double-click to open ${p.name}` : undefined}
    >
      <Td className="pl-6 py-4">
        <Link
          href={`/sitesv-sites/${encodeURIComponent(p.id)}`}
          className="font-bold text-white! underline-offset-2 hover:underline"
        >
          {p.name}
        </Link>
      </Td>
      <Td className="font-medium text-zinc-200 py-4">{p.customerName ?? <Dash />}</Td>
      <Td className="text-zinc-200 py-4">
        <span className="block max-w-[180px] truncate" title={p.location ?? undefined}>
          {p.location ?? <Dash />}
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
      <Td className="text-zinc-200 font-medium py-4 tabular-nums">
        {p.daysOnSite !== undefined ? p.daysOnSite : <Dash />}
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
        {/* Gated per-site on /me. A supervisor never edits or deletes a project. */}
        <div className="flex items-center justify-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpen}
            title="View site"
            aria-label="View site"
            className="p-1 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
          >
            <Eye className="size-4" />
          </button>
          {canCamera && (
            <Link
              href={`/sitesv-sites/${encodeURIComponent(p.id)}?tab=camera`}
              title="Live camera"
              aria-label="Live camera"
              className="group/cam p-1 transition-colors cursor-pointer"
            >
              {/* Colour on the icon: global `a { color: inherit }` outranks a
                  text-* utility on the anchor itself. */}
              <Camera className="size-4 text-[#A78BFA] group-hover/cam:text-[#C4B5FD] transition-colors" />
            </Link>
          )}
          {canDrawings && (
            <Link
              href={`/sitesv-sites/${encodeURIComponent(p.id)}?tab=floor-plans`}
              title="Floor plans"
              aria-label="Floor plans"
              className="group/dwg p-1 transition-colors cursor-pointer"
            >
              <FileStack className="size-4 text-[#38BDF8] group-hover/dwg:text-[#7DD3FC] transition-colors" />
            </Link>
          )}
          {canLog && (
            <Link
              href={`/sitesv-sites/${encodeURIComponent(p.id)}?tab=updates`}
              title="Site updates"
              aria-label="Site updates"
              className="group/log p-1 transition-colors cursor-pointer"
            >
              <ClipboardList className="size-4 text-[#22C55E] group-hover/log:text-[#4ADE80] transition-colors" />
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
    <span className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-normal whitespace-nowrap ${textColor}`}>
      <span className="text-[10px]">•</span>
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}

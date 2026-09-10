"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, ChevronLeft, ChevronRight, Eye, CreditCard, ClipboardList, Camera, Pencil, Trash2, IndianRupee, Wallet, TrendingUp, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { deleteProject, fetchMyProjects, type Project } from "@/lib/projects";
import { isDemoProject } from "@/lib/demo";
import { useProjectsAccess } from "@/lib/client/use-projects-access";
import { PERMISSIONS, hasPermission, type ProjectAccess } from "@/lib/permissions";

const PAGE_SIZE = 8;

// Shared uniform placement & size for all metric card art
const METRIC_ART =
  "pointer-events-none select-none hidden sm:block object-contain object-bottom absolute -bottom-1.5 right-2 h-[88px] w-[96px] " +
  "opacity-95 transition-transform group-hover:scale-105";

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

export default function FinanceDashboard({ userName }: { userName: string }) {
  const router = useRouter();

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

  const inProgress = projects.filter(isInProgress).length;
  const needsAttention = projects.filter(isDelayed).length;

  const avgProgress = useMemo(() => {
    const known = projects.filter((p) => p.progressPercent !== undefined);
    if (known.length === 0) return null;
    const sum = known.reduce((acc, p) => acc + (p.progressPercent ?? 0), 0);
    return Math.round(sum / known.length);
  }, [projects]);

  // Aggregate financial metrics for finance user
  const financialTotals = useMemo(() => {
    let totalBudget = 0;
    let totalPaid = 0;
    let hasBudget = false;

    for (const p of projects) {
      if (typeof p.totalBudgetInr === "number") {
        totalBudget += p.totalBudgetInr;
        hasBudget = true;
      }
      if (typeof p.amountPaidInr === "number") {
        totalPaid += p.amountPaidInr;
      }
    }

    const pending = Math.max(0, totalBudget - totalPaid);
    const collectionRate = totalBudget > 0 ? Math.round((totalPaid / totalBudget) * 100) : 0;

    return { totalBudget, totalPaid, pending, collectionRate, hasBudget };
  }, [projects]);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tight !text-white">
          Dashboard
        </h1>
        <Button
          asChild
          className="whitespace-nowrap bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] hover:brightness-110 text-white font-bold text-xs sm:text-sm md:text-base px-4 py-2 sm:px-6 sm:py-3 rounded-full cursor-pointer transition-all shadow-[0_4px_20px_rgba(200,149,60,0.35)] border border-[#F5C77E]/40"
        >
          <Link href="/finance-payments">View all payments</Link>
        </Button>
      </div>

      <div className="rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-6 sm:p-8 flex flex-col gap-6 shadow-[0_0_40px_rgba(201,146,59,0.22)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-[#C9A24D]/15 blur-3xl pointer-events-none rounded-full" />

        <div className="relative z-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-white font-serif font-bold">{getGreeting()}, </span>
            <span className="text-[#E5C158] font-serif font-bold">{userName}</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 font-medium">
            Finance User — here&apos;s what&apos;s happening across your projects
          </p>
        </div>

        {/* 4 Primary KPI Cards in exact dashboard screenshot style */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          {/* 1st KPI: Assigned Projects */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Assigned Projects</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-serif font-extrabold text-[#E5C158]">
                {loading ? "—" : String(projects.length)}
              </span>
              <img
                src="/admin/dash-projects-created.webp"
                alt=""
                aria-hidden
                className={METRIC_ART}
              />
            </div>
          </div>

          {/* 2nd KPI: Total Portfolio Budget */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Total Portfolio Budget</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-serif font-extrabold text-[#E5C158]">
                {loading ? "—" : `₹${financialTotals.totalBudget.toLocaleString("en-IN")}`}
              </span>
              <img
                src="/admin/dash-in-progress.webp"
                alt=""
                aria-hidden
                className={METRIC_ART}
              />
            </div>
          </div>

          {/* 3rd KPI: Total Received / Paid */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Total Received / Paid</span>
            <div className="flex items-end justify-between relative z-10">
              <div className="min-w-0">
                <span className="block text-3xl font-serif font-extrabold leading-none text-[#E5C158]">
                  {loading ? "—" : `₹${financialTotals.totalPaid.toLocaleString("en-IN")}`}
                </span>
                <span className="block text-[11px] font-medium text-zinc-500 mt-1">
                  {financialTotals.collectionRate}% collected
                </span>
              </div>
              <img
                src="/admin/doc-approved.webp"
                alt=""
                aria-hidden
                className={METRIC_ART}
              />
            </div>
          </div>

          {/* 4th KPI: Pending Receivables */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Pending Receivables</span>
            <div className="flex items-end justify-between relative z-10">
              <div className="min-w-0">
                <span className="block text-3xl font-serif font-extrabold leading-none text-[#E5C158]">
                  {loading ? "—" : `₹${financialTotals.pending.toLocaleString("en-IN")}`}
                </span>
                <span className="block text-[11px] font-medium text-zinc-500 mt-1">
                  Delayed or on hold
                </span>
              </div>
              <img
                src="/admin/doc-pending.webp"
                alt=""
                aria-hidden
                className={METRIC_ART}
              />
            </div>
          </div>
        </div>
      </div>

      <section className="flex flex-col rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-5 sm:p-7 shadow-[0_0_40px_rgba(201,146,59,0.22)] gap-6 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold !text-white">
            Your Projects
          </h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-[448px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search projects by name, customer, location or status…"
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
          <table className="w-full min-w-[950px] text-left border-separate border-spacing-y-2">
            <thead>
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
                  {query ? "No projects match your search." : "You have no projects assigned yet."}
                </td></tr>
              ) : (
                pageRows.map((p, idx) => (
                  <Row
                    key={p.id}
                    p={p}
                    rowIndex={idx}
                    access={accessById[p.id]}
                    onOpen={() => router.push(`/finance-payments/${encodeURIComponent(p.id)}`)}
                    onDeleted={(id) => setProjects((curr) => curr.filter((x) => x.id !== id))}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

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
            )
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
  onDeleted,
}: {
  p: Project;
  rowIndex?: number;
  access?: ProjectAccess;
  onOpen?: () => void;
  onDeleted?: (id: string) => void;
}) {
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

  const progressVal = p.progressPercent;
  const hasProgress = progressVal !== undefined;
  const progressTextColor = !hasProgress ? "text-zinc-500"
    : progressVal >= 80 ? "text-[#16A34A]" : progressVal >= 50 ? "text-[#EA580C]" : "text-[#DC2626]";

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
            href={`/finance-payments/${encodeURIComponent(p.id)}`}
            className="font-bold text-white! underline-offset-2 hover:underline capitalize"
          >
            {p.name ? p.name.replace(/\b[a-z]/g, (l) => l.toUpperCase()) : ""}
          </Link>
          {isDemo && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-[10.5px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 whitespace-nowrap">
              Demo Project
            </span>
          )}
        </div>
      </Td>
      <Td className="font-medium text-zinc-200 py-4 capitalize">
        {p.customerName ? p.customerName.replace(/\b[a-z]/g, (l) => l.toUpperCase()) : <Dash />}
      </Td>
      <Td className="text-zinc-200 py-4">
        <span className="block max-w-[180px] truncate capitalize" title={p.location ?? undefined}>
          {p.location ? p.location.replace(/\b[a-z]/g, (l) => l.toUpperCase()) : <Dash />}
        </span>
      </Td>
      <Td className="py-4">
        <span className={`text-xs font-bold tabular-nums !font-sans ${progressTextColor}`}>
          {hasProgress ? `${Math.round(progressVal)}%` : "—"}
        </span>
      </Td>
      <Td className="text-white font-extrabold py-4">{formatInr(p.totalBudgetInr)}</Td>
      <Td className="text-white font-extrabold py-4">{formatInr(p.amountPaidInr)}</Td>
      <Td className="py-4"><StatusPill status={p.status} index={rowIndex} /></Td>
      <Td className="px-4 text-center py-4">
        <div className="flex items-center justify-center gap-2 shrink-0">
          {canView && (
            <Link
              href={`/finance-payments/${encodeURIComponent(p.id)}`}
              title="View project"
              aria-label="View project"
              style={{ color: "#EAB308" }}
              className="p-1 text-[#EAB308] hover:text-[#FACC15] transition-colors cursor-pointer"
            >
              <Eye className="size-4 text-[#EAB308]" strokeWidth={2} />
            </Link>
          )}
          {canPayment && (
            <Link
              href={`/finance-payments/${encodeURIComponent(p.id)}?tab=payments`}
              title="Payments & milestones"
              aria-label="Payments & milestones"
              style={{ color: "#3B82F6" }}
              className="p-1 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              <CreditCard className="size-4 text-[#3B82F6]" strokeWidth={2} />
            </Link>
          )}
          {canBoq && (
            <Link
              href={`/finance-payments/${encodeURIComponent(p.id)}?tab=boq`}
              title="BOQ & estimates"
              aria-label="BOQ & estimates"
              style={{ color: "#22C55E" }}
              className="p-1 text-[#22C55E] hover:text-[#4ADE80] transition-colors cursor-pointer"
            >
              <ClipboardList className="size-4 text-[#22C55E]" strokeWidth={2} />
            </Link>
          )}
          {canCamera && (
            <Link
              href={`/finance-payments/${encodeURIComponent(p.id)}?tab=camera`}
              title="Live site camera"
              aria-label="Live site camera"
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
              title="Delete project"
              aria-label="Delete project"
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

function formatInr(n?: number) {
  if (n === undefined) return <Dash />;
  return `₹${n.toLocaleString("en-IN")}`;
}

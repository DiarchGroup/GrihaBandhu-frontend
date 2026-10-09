"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Folder, Layers, Users, Loader2, Search,
  MoreVertical, ChevronLeft, ChevronRight,
  Pencil, Trash2, LayoutGrid, Timer, Eye, Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  deleteProject,
  enrichProjects,
  fetchMyOrganization,
  fetchOrganizations,
  fetchOrgMembers,
  fetchProjects,
  fetchProjectsForOrg,
  projectMatchesQuery,
  type DirectoryUser,
  type Organization,
  type Project,
} from "@/lib/projects";
import { isDemoProject } from "@/lib/demo";
import { toCamelCase } from "@/lib/utils";
import DemoProjectTag from "@/components/dashboard/DemoProjectTag";
import { useScope } from "@/lib/scope";
import AddProjectModal from "../../orgadmin-projects/_components/AddProjectModal";
import ContactInquiriesModal, { type ContactInquiry } from "./ContactInquiriesModal";

const PAGE_SIZE = 8;




// Fixed-size container & art for the four metric cards: identically placed and sized
// with the image centered inside so varying aspect ratios maintain exact alignment.
const METRIC_ART_CONTAINER =
  "pointer-events-none select-none hidden sm:flex items-center justify-center absolute right-3.5 top-2.5 w-[94px] h-[84px]";
const METRIC_ART_IMG =
  "max-h-full max-w-full object-contain opacity-95";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function OrgAdminDashboard({
  adminName,
  myOrgId,
  orgName,
  isPlatformAdmin = false,
}: {
  adminName: string;
  myOrgId?: string | null;
  orgName?: string;
  // Platform admin: org card shows the org count, and the org selector is
  // shown so projects can be scoped to any organization.
  isPlatformAdmin?: boolean;
}) {
  const router = useRouter();
  const { selectedOrg } = useScope();
  // Depend on the id string, not the object — useScope() rebuilds selectedOrg
  // from the URL each render, so using the object as an effect dep would loop.
  // Org-admin defaults to their own org. Platform admin defaults to "All
  // Organizations" (null → fan-out across every org); a dropdown pick overrides.
  const scopedOrgId = selectedOrg?.id ?? (isPlatformAdmin ? null : myOrgId ?? null);

  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  // Org-admin's own org name, from GET /api/v1/organizations/me.
  const [myOrgName, setMyOrgName] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  // Org member count for the Team Members card — the same list the Teams page
  // tabulates, so the two never disagree.
  const [teamMembers, setTeamMembers] = useState(0);
  const [orgMembers, setOrgMembers] = useState<DirectoryUser[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchOrgMembers()
      .then((list) => {
        if (active) {
          setTeamMembers(list.length);
          setOrgMembers(list);
        }
      })
      .finally(() => { if (active) setLoadingMembers(false); });
    return () => { active = false; };
  }, []);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // Statuses set in the Projects UI (frontend-only shared store).
  const [editProject, setEditProject] = useState<Project | null>(null);

  useEffect(() => {
    let active = true;
    if (isPlatformAdmin) {
      // Platform admin needs the full list for the org count + selector.
      fetchOrganizations().then((orgs) => active && setOrganizations(orgs));
    } else {
      // Org-admin only needs its own org name.
      fetchMyOrganization().then((org) => active && setMyOrgName(org?.label ?? null));
    }
    return () => { active = false; };
  }, [isPlatformAdmin]);

  // Org-admins load via GET /projects (org-scoped, any member). Platform admin uses
  // the platform-only per-org endpoint: a picked org, or fan-out for "all".
  const fetchScopedProjects = useCallback(async (): Promise<Project[]> => {
    if (!isPlatformAdmin) return fetchProjects();
    if (scopedOrgId) return fetchProjectsForOrg(scopedOrgId);
    return fetchProjects();
  }, [isPlatformAdmin, scopedOrgId]);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    const list = await fetchScopedProjects();
    setProjects(list);
    setLoading(false);
    const enriched = await enrichProjects(list);
    setProjects(enriched);
  }, [fetchScopedProjects]);

  useEffect(() => {
    let active = true;
    setPage(1);
    (async () => {
      setLoading(true);
      const list = await fetchScopedProjects();
      if (active) { setProjects(list); setLoading(false); }
      const enriched = await enrichProjects(list);
      if (active) { setProjects(enriched); }
    })();
    return () => { active = false; };
  }, [fetchScopedProjects]);

  // Status is persisted on the project now, so the backend value stands — the
  // old frontend-only overlay would mask a status set elsewhere.
  const withStatus = projects;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return withStatus;
    // Status, email, phone, and member identities included so searching by client email matches.
    return withStatus.filter((p) => projectMatchesQuery(p, q, orgMembers));
  }, [withStatus, query, orgMembers]);

  const totalProjects = projects.length;
  const totalRevenue = useMemo(() => {
    return projects.reduce((acc, p) => acc + (p.amountPaidInr ?? 0), 0);
  }, [projects]);

  const totalPending = useMemo(() => {
    return projects.reduce((acc, p) => {
      const budget = p.totalBudgetInr ?? 0;
      const paid = p.amountPaidInr ?? 0;
      return acc + Math.max(0, budget - paid);
    }, 0);
  }, [projects]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // Org-admin's org name comes from GET /api/v1/organizations/me (myOrgName).
  // The SSR-passed orgName is only a fallback shown while that call is loading.
  const resolvedOrgName = myOrgName ?? orgName;

  const scopeLabel = selectedOrg ? selectedOrg.label : resolvedOrgName || "All Organizations";

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isInquiriesOpen, setIsInquiriesOpen] = useState(false);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [inquiriesCount, setInquiriesCount] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    async function loadInquiries() {
      try {
        const res = await fetch("/api/contact");
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (Array.isArray(data?.inquiries) ? data.inquiries : []);
          if (!cancelled) {
            setInquiries(list);
            setInquiriesCount(list.length);
          }
        }
      } catch {
        // Leave empty if offline
      }
    }
    loadInquiries();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-6 ">
      {/* Top Page Header Row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tight !text-white">
          Dashboard
        </h1>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="whitespace-nowrap bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] hover:brightness-110 text-white font-bold text-xs sm:text-sm md:text-base px-4 py-2 sm:px-6 sm:py-3 rounded-full cursor-pointer transition-all shadow-[0_4px_20px_rgba(200,149,60,0.35)] border border-[#F5C77E]/40"
          >
            + Add new project
          </Button>

          <button
            type="button"
            onClick={() => setIsInquiriesOpen(true)}
            className="relative group inline-flex items-center gap-2 sm:gap-2.5 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-[#181614] hover:bg-[#221e1a] border border-[#C9A24D]/60 hover:border-[#E5C158] transition-all duration-200 cursor-pointer shadow-[0_2px_14px_rgba(201,162,77,0.18)] hover:shadow-[0_4px_20px_rgba(201,162,77,0.3)]"
          >
            <Mail className="size-4 text-[#E5C158] transition-transform duration-200 group-hover:scale-110" />
            <span className="text-[#E5C158] font-serif font-bold text-xs sm:text-sm tracking-wide">
              Contact Inquiries
            </span>
            {inquiriesCount > 0 && (
              <span className="absolute -top-1.5 -right-1 bg-[#EF4444] text-white text-[11px] font-bold rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center shadow-[0_2px_6px_rgba(239,68,68,0.5)] border border-[#181614]">
                {inquiriesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Hero Dark Container */}
      <div className="rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-6 sm:p-8 flex flex-col gap-6 shadow-[0_0_40px_rgba(201,146,59,0.22)] relative overflow-hidden">
        {/* Luminous warm golden ambient shade glow along top inner rim */}
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-[#C9A24D]/15 blur-3xl pointer-events-none rounded-full" />

        {/* Top Greeting */}
        <div className="relative z-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-white font-serif font-bold">{getGreeting()}, </span>
            <span className="text-[#E5C158] font-serif font-bold">
              {adminName}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 font-medium">
            Org Admin — here&apos;s what&apos;s happening across your organization
          </p>
        </div>

        {/* Metric Cards 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          {/* Card 1: Organization */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Organization</span>
            <div className="flex items-end justify-between relative z-10">
              {/* Capped at two lines: the shorter card would clip a long name
                  mid-glyph, and an ellipsis reads better than a cut-off word. */}
              <span
                className="font-serif font-bold text-xl sm:text-2xl text-white max-w-[140px] leading-snug line-clamp-2 break-words"
                title={resolvedOrgName || "GrihaBandhu"}
              >
                {resolvedOrgName || "GrihaBandhu"}
              </span>
            </div>
            <div className={METRIC_ART_CONTAINER}>
              <img
                src="/admin/dash-organization.webp"
                alt=""
                aria-hidden
                className={METRIC_ART_IMG}
              />
            </div>
          </div>

          {/* Card 2: Projects Created */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Projects Created</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {loading ? "—" : String(totalProjects)}
              </span>
            </div>
            <div className={METRIC_ART_CONTAINER}>
              <img
                src="/admin/dash-projects-created.webp"
                alt=""
                aria-hidden
                className={METRIC_ART_IMG}
              />
            </div>
          </div>

          {/* Card 3: Total Revenue */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Total Revenue</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-2xl sm:text-[25px] font-extrabold text-[#E5C158] truncate">
                {loading ? "—" : `₹${Math.round(totalRevenue).toLocaleString("en-IN")}`}
              </span>
            </div>
            <div className={METRIC_ART_CONTAINER}>
              <img
                src="/admin/payment-wallet-cards.webp"
                alt=""
                aria-hidden
                className={METRIC_ART_IMG}
              />
            </div>
          </div>

          {/* Card 4: Pending Amount */}
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Pending Amount</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-2xl sm:text-[25px] font-extrabold text-[#E5C158] truncate">
                {loading ? "—" : `₹${Math.round(totalPending).toLocaleString("en-IN")}`}
              </span>
            </div>
            <div className={METRIC_ART_CONTAINER}>
              <img
                src="/admin/payment-wallet-alert.webp"
                alt=""
                aria-hidden
                className={METRIC_ART_IMG}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Section: Top Projects */}
      <section className="flex flex-col rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-5 sm:p-7 shadow-[0_0_40px_rgba(201,146,59,0.22)] gap-6 relative overflow-hidden">
        {/* Luminous warm golden ambient shade glow along top inner rim */}
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold !text-white">
            Top Projects
          </h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-[448px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search projects by name, customer, email, location or status…"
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

        {/* Height follows the rows — no vertical scroll, so a full page is always
            visible. overflow-x only: the table has a 950px floor and still needs
            to scroll sideways on a narrow viewport. */}
        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[950px] text-left border-separate border-spacing-y-2">
            <thead>
              {/* Sticky cells (not the row) so the labels stay put while the page
                  itself scrolls. */}
              <tr className="bg-[#202023] text-[#C9A24D] text-xs sm:text-sm font-semibold rounded-2xl">
                <th className="sticky top-0 z-10 bg-[#202023] py-4 pl-6 rounded-l-2xl font-semibold">Project</th>
                <th className="sticky top-0 z-10 bg-[#202023] py-4 px-4 font-semibold">Customer Name</th>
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
                  {query ? "No projects match your search." : "No projects found."}
                </td></tr>
              ) : (
                pageRows.map((p, idx) => (
                  <Row
                    key={p.id}
                    p={p}
                    rowIndex={idx}
                    onOpen={() => router.push(`/orgadmin-projects/${encodeURIComponent(p.id)}`)}
                    onEdit={() => setEditProject(p)}
                    onDeleted={loadProjects}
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
                // Same dark disc as the arrow buttons; the active page is marked
                // by white text rather than an inverted fill.
                className={`grid size-9 shrink-0 place-items-center rounded-full bg-[#1A1A1D] text-[13px] font-semibold transition-colors cursor-pointer ${
                  n === page
                    ? "text-white"
                    : "text-zinc-400 hover:bg-white/[0.08] hover:text-white"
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

      <AddProjectModal
        open={!!editProject || isCreateOpen}
        onClose={() => { setEditProject(null); setIsCreateOpen(false); }}
        editProject={editProject}
        onSaved={loadProjects}
      />

      <ContactInquiriesModal
        open={isInquiriesOpen}
        inquiries={inquiries}
        onClose={() => setIsInquiriesOpen(false)}
      />
    </div>
  );
}

function capitalizeText(str?: string | null): string {
  return toCamelCase(str);
}

function Row({ p, rowIndex = 0, onOpen, onEdit, onDeleted }: { p: Project; rowIndex?: number; onOpen?: () => void; onEdit: () => void; onDeleted: () => void }) {
  // progress_percent as GET /projects sends it. Absent means unknown, so the
  // cell shows a dash rather than a made-up figure.
  const progressVal = p.progressPercent;
  const hasProgress = progressVal !== undefined;
  const progressColor = !hasProgress ? "bg-zinc-700"
    : progressVal >= 80 ? "bg-[#16A34A]" : progressVal >= 50 ? "bg-[#EA580C]" : "bg-[#DC2626]";
  const progressTextColor = !hasProgress ? "text-zinc-500"
    : progressVal >= 80 ? "text-[#16A34A]" : progressVal >= 50 ? "text-[#EA580C]" : "text-[#DC2626]";

  // Double-click to open, so a single click can still select text. closest()
  // lets the action buttons keep their own clicks.
  const openRow = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (!onOpen) return;
    const target = e.target as HTMLElement;
    if (target.closest("a,button,input,select,[role='combobox'],[role='listbox']")) return;
    // A double-click selects a word; clear it before navigating.
    window.getSelection()?.removeAllRanges();
    onOpen();
  };

  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";

  const formattedName = capitalizeText(p.name);
  const formattedCustomer = capitalizeText(p.customerName ?? "Yash Pathak");
  const formattedLocation = capitalizeText(p.location ?? "Bihar, Patna");

  return (
    <tr
      className={`text-xs sm:text-sm odd:bg-[#121214] even:bg-[#171719] hover:bg-zinc-800/30 transition-colors border-b border-zinc-800/40 ${onOpen ? "cursor-pointer" : ""}`}
      onDoubleClick={openRow}
      title={onOpen ? `Double-click to open ${formattedName}` : undefined}
    >
      <Td className="pl-6 py-4">
        {/* A real link, not an onClick: middle-click and open-in-new-tab work. */}
        <div className="inline-flex items-center gap-2 flex-wrap">
          <Link
            href={`/orgadmin-projects/${encodeURIComponent(p.id)}`}
            className="font-bold text-white! underline-offset-2 hover:underline capitalize"
          >
            {formattedName}
          </Link>
          {isDemo && <DemoProjectTag />}
        </div>
      </Td>
      <Td className="font-medium text-zinc-200 py-4">
        <div className="flex flex-col">
          <span className="capitalize">{formattedCustomer}</span>
          {p.clientEmail && (
            <span className="text-[11px] text-zinc-400 font-normal lowercase tracking-normal">
              {p.clientEmail}
            </span>
          )}
          {(p.clientPhone || p.customerPhone) && (
            <span className="text-[11px] text-zinc-400 font-normal tracking-normal">
              {p.clientPhone || p.customerPhone}
            </span>
          )}
        </div>
      </Td>
      {/* Capped and clipped: a full street address would otherwise stretch the
          column past every other one. title= shows it whole on hover. */}
      <Td className="text-zinc-200 py-4">
        <span
          className="block max-w-[180px] truncate capitalize"
          title={formattedLocation}
        >
          {formattedLocation}
        </span>
      </Td>
      <Td className="py-4">
        <span className={`text-xs font-bold tabular-nums !font-sans ${progressTextColor}`}>
          {hasProgress ? `${Math.round(progressVal)}%` : "—"}
        </span>
      </Td>
      <Td className="text-white font-extrabold py-4">
        {p.totalBudgetInr === undefined ? "—" : formatInr(p.totalBudgetInr)}
      </Td>
      <Td className="text-white font-extrabold py-4">
        {p.amountPaidInr === undefined ? "—" : formatInr(p.amountPaidInr)}
      </Td>
      <Td className="py-4"><StatusPill status={p.status} index={rowIndex} /></Td>
      <Td className="px-4 text-center py-4">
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
    <div className="flex items-center justify-center gap-2 shrink-0">
      {onOpen && (
        <button
          type="button"
          onClick={onOpen}
          title="View project"
          aria-label="View project"
          className="p-1 text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
        >
          <Eye className="size-4" />
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        title="Edit project"
        aria-label="Edit project"
        className="p-1 text-[#22C55E] hover:text-[#4ADE80] transition-colors cursor-pointer"
      >
        <Pencil className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => setConfirmDelete(true)}
        title="Delete project"
        aria-label="Delete project"
        className="p-1 text-[#EF4444] hover:text-[#F87171] transition-colors cursor-pointer"
      >
        <Trash2 className="size-4" />
      </button>

      {confirmDelete && (
        <ConfirmDeleteModal
          eyebrow="Delete project"
          body={
            <>
              <span className="font-medium text-white/85">{p.name}</span> and everything
              linked to it will be permanently deleted. This action cannot be undone.
            </>
          }
          details={[
            "All payments and receipts",
            "Estimates and BOQ lines",
            "Milestones and schedule",
            "Design documents and floor plans",
            "Site logs and photos",
            "Team members and role assignments",
          ]}
          error={error}
          busy={deleting}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={doDelete}
        />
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

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-3 align-middle ${className}`}>{children}</td>;
}
function Dash() { return <span className="text-zinc-500">—</span>; }

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-[#18181A] px-4 py-2.5 flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-lg bg-zinc-800 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 leading-tight">{label}</p>
        <p className="text-xl font-extrabold text-white leading-tight truncate">{value}</p>
      </div>
    </div>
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

// Windowed page list with ellipses, e.g. [1, 2, 3, …, 8] — keeps the control
// narrow once there are more pages than fit.
function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const start = Math.min(Math.max(1, page - 1), pageCount - 3);
  for (let n = start; n < start + 3; n++) out.push(n);
  if (start + 3 < pageCount) out.push("…");
  out.push(pageCount);
  return out;
}

// Palette matches the projects table's status colours (statusText there), so a
// status reads the same on both screens: On Track green, In Progress yellow,
// Delayed red, Completed grey, On Hold orange.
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

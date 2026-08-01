"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search, SlidersHorizontal, FileStack, RotateCcw, Loader2, X,
  ChevronDown, ChevronLeft, ChevronRight, Check, Eye, Pencil, Trash2,
} from "lucide-react";
import { fetchProjects } from "@/lib/projects";
import { useDocumentOverrides } from "@/lib/document-files-store";
import {
  toDocumentProject, rollup, approvedPercent, type DocumentProject,
} from "./documents-data";

const PAGE_SIZE = 5;

// Status filter -> the rollup field a project must have a non-zero count in.
const STATUS_OPTIONS = ["Approved", "Pending", "Rejected"] as const;

// "Any documents" volume buckets, matched against a project's document count.
const VOLUME_RANGES: Record<string, [number, number]> = {
  "1–5 documents": [1, 5],
  "6–10 documents": [6, 10],
  "11+ documents": [11, Number.MAX_SAFE_INTEGER],
};
const VOLUME_OPTIONS = Object.keys(VOLUME_RANGES);

// myOrgId/orgName are accepted for the page's call signature; the redesigned
// header doesn't surface the org chip, and the list is already org-scoped.
export default function DocumentsView(_props: { myOrgId: string | null; orgName: string }) {
  const router = useRouter();
  const [projects, setProjects] = useState<DocumentProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [volumeFilter, setVolumeFilter] = useState("");
  const [page, setPage] = useState(1);
  const overrides = useDocumentOverrides();

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      const list = await fetchProjects();
      if (!active) return;
      setProjects(list.map((p, i) => toDocumentProject(p, i)));
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  // Apply any local document edits on top of the generated sets.
  const withOverrides = useMemo(
    () => projects.map((p) => (overrides[p.id] ? { ...p, files: overrides[p.id] } : p)),
    [projects, overrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const range = VOLUME_RANGES[volumeFilter];
    const status = statusFilter.toLowerCase();
    return withOverrides.filter((p) => {
      const matchesQuery =
        !q || [p.name, p.code, p.location].some((v) => v?.toLowerCase().includes(q));
      const r = rollup(p.files);
      const matchesVolume = !range || (r.total >= range[0] && r.total <= range[1]);
      const matchesStatus =
        !status ||
        (status === "approved" && r.approved > 0) ||
        (status === "pending" && r.pending > 0) ||
        (status === "rejected" && r.rejected > 0);
      return matchesQuery && matchesVolume && matchesStatus;
    });
  }, [withOverrides, query, statusFilter, volumeFilter]);

  // Platform-wide totals across every (filtered) project.
  const totals = useMemo(() => rollup(filtered.flatMap((p) => p.files)), [filtered]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const share = (n: number) => (totals.total ? `${((n / totals.total) * 100).toFixed(2)}% of total` : "—");
  const resetAll = () => { setQuery(""); setStatusFilter(""); setVolumeFilter(""); setPage(1); };
  const open = (id: string) => router.push(`/admin-documents/${encodeURIComponent(id)}`);

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Documents
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total documents" value={String(totals.total)} sub="Across all projects" tone="plain" image="/doc-total.webp" />
        <StatCard label="Approved" value={String(totals.approved)} sub={share(totals.approved)} tone="green" image="/doc-approved.webp" />
        <StatCard label="Pending reviews" value={String(totals.pending)} sub={share(totals.pending)} tone="amber" image="/doc-pending.webp" />
        <StatCard label="Rejected" value={String(totals.rejected)} sub={share(totals.rejected)} tone="red" image="/doc-rejected.webp" />
      </div>

      {/* Filter bar — same gold capsule as the projects page. */}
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
            icon={<FileStack className="size-3.5" strokeWidth={1.75} />}
            value={volumeFilter}
            onChange={(v) => { setVolumeFilter(v); setPage(1); }}
            placeholder="Any documents"
            options={VOLUME_OPTIONS}
          />
        </div>

        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search document by name, properties, customer or location..."
            className="h-11 w-full rounded-full bg-[#161514] pl-11 pr-10 text-[12.5px] text-white outline-none transition-colors placeholder:text-white/40 focus:bg-[#1B1A19]"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={resetAll}
          disabled={!query && !statusFilter && !volumeFilter}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Documents</h2>
        </header>

        {/* Fixed height (header + a full 5-row page) so the card doesn't resize
            on short or filtered pages. */}
        <div className="no-scrollbar h-[390px] overflow-auto">
          <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Project</Th>
                <Th>Documents</Th>
                <Th>Approved</Th>
                <Th>Pending</Th>
                <Th>Rejected</Th>
                <Th className="w-[180px]">Approval rate</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading documents…</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={7} className="py-14 text-center text-sm text-white/45">
                  {query || statusFilter || volumeFilter ? "No projects match your filters." : "No projects found."}
                </td></tr>
              ) : (
                pageRows.map((p, i) => <ProjectRow key={p.id} p={p} index={i} onOpen={() => open(p.id)} />)
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <PagerButton disabled={page <= 1} onClick={() => setPage((n) => n - 1)} aria-label="Previous page">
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
        <PagerButton disabled={page >= pageCount} onClick={() => setPage((n) => n + 1)} aria-label="Next page">
          <ChevronRight className="size-5" />
        </PagerButton>
      </div>
    </div>
  );
}

/* ---------- Projects table row ---------- */

function ProjectRow({ p, index, onOpen }: { p: DocumentProject; index: number; onOpen: () => void }) {
  const r = rollup(p.files);
  const pct = approvedPercent(p);
  // Zebra stripe on cells: border-separate won't paint a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        <span className="font-medium text-white">{p.name}</span>
      </Td>
      <Td className={`${cell} text-white/85`}>{r.total}</Td>
      <Td className={`${cell} font-semibold text-[#22C55E]`}>{r.approved}</Td>
      <Td className={`${cell} font-semibold ${r.pending ? "text-[#F0B429]" : "text-white/35"}`}>{r.pending}</Td>
      <Td className={`${cell} font-semibold ${r.rejected ? "text-[#F04438]" : "text-white/35"}`}>{r.rejected}</Td>
      <Td className={cell}>
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-[90px] shrink-0 overflow-hidden rounded-full bg-white/[0.09]">
            <span className="block h-full rounded-full bg-[#22C55E]" style={{ width: `${pct}%` }} />
          </span>
          <span className="text-[11px] font-semibold tabular-nums text-[#22C55E]">{pct}%</span>
        </span>
      </Td>
      <Td className={`${cell} pr-5`}>
        <span className="flex items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={onOpen}
            aria-label={`View ${p.name}`}
            title="View documents"
            className="p-1 text-[#C77DFF] transition-colors hover:text-[#E0AAFF] cursor-pointer"
          >
            <Eye className="size-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Edit ${p.name}`}
            title="Edit"
            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${p.name}`}
            title="Delete"
            className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer"
          >
            <Trash2 className="size-4" />
          </button>
        </span>
      </Td>
    </tr>
  );
}

/* ---------- Stat card ---------- */

const TONES = {
  plain: "text-white",
  green: "text-[#22C55E]",
  amber: "text-[#F0B429]",
  red: "text-[#F04438]",
} as const;

function StatCard({
  label, value, sub, tone, image,
}: {
  label: string; value: string; sub: string; tone: keyof typeof TONES; image: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-4 py-4">
      <div className="min-w-0">
        <p className="text-[12px] text-white/60">{label}</p>
        <p className={`mt-1.5 text-[26px] font-bold leading-none tabular-nums ${TONES[tone]}`}>{value}</p>
        <p className="mt-2 text-[11px] text-white/40">{sub}</p>
      </div>
      {/* Decorative art sits beside the text at its natural size, so nothing
          is scaled up or cropped by the card edge. */}
      <img
        src={image}
        alt=""
        aria-hidden
        className="pointer-events-none max-h-[92px] w-auto max-w-[45%] shrink-0 select-none object-contain"
      />
    </div>
  );
}

/* ---------- Toolbar filter chip ---------- */

function FilterSelect({
  icon, value, onChange, placeholder, options,
}: {
  icon: React.ReactNode; value: string; onChange: (v: string) => void;
  placeholder: string; options: string[];
}) {
  const active = value !== "";
  const items = ["", ...options];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);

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
        if (open && items[activeIndex] !== undefined) { onChange(items[activeIndex]); setOpen(false); }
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
        <span className={`whitespace-nowrap text-[12.5px] font-semibold ${active ? "text-white" : "text-white/70"}`}>
          {active ? value : placeholder}
        </span>
        <ChevronDown className={`size-3.5 shrink-0 text-white/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={placeholder}
          className="absolute left-0 top-[calc(100%+6px)] z-[80] min-w-[200px] overflow-hidden rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]"
        >
          {items.map((opt, i) => (
            <li
              key={opt || "__all"}
              role="option"
              aria-selected={opt === value}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-colors ${
                opt === value ? "text-[#C9A24D]" : opt === "" ? "text-white/45" : "text-white/80"
              } ${i === activeIndex ? "bg-white/[0.07]" : ""}`}
            >
              <span className="truncate">{opt || placeholder}</span>
              {opt === value && <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Table + pager primitives ---------- */

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-white/[0.09] bg-[#191817] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
    >
      {children}
    </button>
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

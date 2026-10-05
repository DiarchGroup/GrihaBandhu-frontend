"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search, SlidersHorizontal, RotateCcw, X, Eye, Loader2,
  ChevronDown, ChevronLeft, ChevronRight, Check,
} from "lucide-react";
import { fetchProjects, type Project } from "@/lib/projects";
import { isDemoProject } from "@/lib/demo";
import DemoProjectTag from "@/components/dashboard/DemoProjectTag";
import { inr } from "./payments-data";

// Payment state derived from the project record alone: nothing paid, part paid,
// or settled in full.
const STATUS_OPTIONS = ["Unpaid", "Partly paid", "Fully paid"] as const;

const PAGE_SIZE = 8;

// One row, entirely from GET /projects.
type PaymentRowData = {
  id: string;
  name: string;
  customerName?: string;
  clientEmail?: string;
  location?: string;
  totalBudget: number;
  amountPaid: number;
  pending: number;
  progress?: number;
  isDemo?: boolean;
};

function toRow(p: Project): PaymentRowData {
  const totalBudget = p.totalBudgetInr ?? 0;
  const amountPaid = p.amountPaidInr ?? 0;
  const isDemo = isDemoProject(p.id, p) || (p.projectType ?? (p as any).project_type ?? "").toString().toUpperCase() === "DEMO";
  return {
    id: p.id,
    name: p.name,
    customerName: p.customerName,
    clientEmail: p.clientEmail,
    location: p.location,
    totalBudget,
    amountPaid,
    // Never negative: an over-collected project shows nothing pending rather
    // than a negative figure.
    pending: Math.max(0, totalBudget - amountPaid),
    progress: p.progressPercent,
    isDemo,
  };
}

export default function PaymentsView(_props: { myOrgId: string | null; orgName: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<PaymentRowData[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // GET /projects is the only source — every column below comes from it.
        const list = await fetchProjects();
        if (active) setRows(list.map(toRow));
      } catch (e: unknown) {
        if (active) {
          setError(e instanceof Error ? e.message : "Couldn't load payments");
          setRows([]);
        }
      }
    })();
    return () => { active = false; };
  }, []);

  const totals = useMemo(() => {
    const list = rows ?? [];
    const budget = list.reduce((s, r) => s + r.totalBudget, 0);
    const paid = list.reduce((s, r) => s + r.amountPaid, 0);
    return {
      budget,
      paid,
      pending: list.reduce((s, r) => s + r.pending, 0),
      projects: list.length,
      // Clamped: over-collected projects would otherwise push this past 100%.
      // Zero budget means there's no rate to state, not 0% collected.
      rate: budget > 0 ? Math.min(100, Math.round((paid / budget) * 100)) : undefined,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    return rows.filter((p) => {
      if (q && ![p.name, p.location, p.customerName, p.clientEmail].some((v) => v?.toLowerCase().includes(q))) {
        return false;
      }
      if (!statusFilter) return true;
      if (statusFilter === "Unpaid") return p.amountPaid <= 0;
      if (statusFilter === "Fully paid") return p.totalBudget > 0 && p.amountPaid >= p.totalBudget;
      if (statusFilter === "Partly paid") return p.amountPaid > 0 && p.amountPaid < p.totalBudget;
      return true;
    });
  }, [rows, query, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const resetAll = () => { setQuery(""); setStatusFilter(""); setPage(1); };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Payment
        </h1>
      </div>

      {/* Summed from GET /projects across every project. */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total budget" value={inr(totals.budget)} sub={`${totals.projects} project${totals.projects === 1 ? "" : "s"}`} image="/admin/payment-invoice-clock.webp" loading={rows === null} imgClass="scale-[1.38]" />
        <StatCard label="Total collected" value={inr(totals.paid)} sub="Amount paid to date" image="/admin/payment-wallet-cards.webp" loading={rows === null} />
        <StatCard label="Pending" value={inr(totals.pending)} sub="Budget not yet collected" image="/admin/payment-wallet-alert.webp" loading={rows === null} />
        <StatCard
          label="Collection rate"
          value={totals.rate !== undefined ? `${totals.rate}%` : "—"}
          sub={totals.rate !== undefined ? "Collected of total budget" : "No budget recorded"}
          image="/admin/payment-wallet-cash.webp"
          loading={rows === null}
        />
      </div>

      {/* Filter bar — same gold capsule as the projects/documents pages. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <FilterSelect
          icon={<SlidersHorizontal className="size-3.5" strokeWidth={1.75} />}
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setPage(1); }}
          placeholder="Status"
          options={[...STATUS_OPTIONS]}
        />

        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search"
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
          disabled={!query && !statusFilter}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Payments</h2>
        </header>

        <div className="no-scrollbar overflow-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Project</Th>
                <Th>Customer</Th>
                <Th>Total budget</Th>
                <Th>Paid</Th>
                <Th>Pending</Th>
                <Th className="w-[180px]">Progress</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows === null ? (
                <tr><td colSpan={7} className="py-20 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading payments…</span>
                </td></tr>
              ) : error ? (
                <tr><td colSpan={7} className="py-20 text-center text-sm text-[#F04438]">{error}</td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={7} className="py-20 text-center text-sm text-white/45">
                  {query || statusFilter
                    ? "No projects match your filters."
                    : "No payment schedules found for your projects."}
                </td></tr>
              ) : (
                pageRows.map((p, i) => (
                  <PaymentRow
                    key={p.id}
                    p={p}
                    index={i}
                    onOpen={() => router.push(`/orgadmin-payments/${p.id}`)}
                  />
                ))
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

/* ---------- Stat card ---------- */

function StatCard({ label, value, sub, image, loading, imgClass }: {
  label: string; value: string; sub: string; image: string; loading: boolean;
  imgClass?: string;
}) {
  return (
    <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] p-3.5 sm:px-4 sm:py-4 overflow-hidden group">
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] sm:text-[12px] text-white/60 leading-tight">{label}</p>
        <p className="mt-1.5 font-[Canela,serif] text-[17px] sm:text-[20px] md:text-[22px] font-bold leading-tight text-white! tabular-nums">
          {loading ? "—" : value}
        </p>
        <p className="mt-1.5 text-[10.5px] sm:text-[11px] text-white/40 leading-tight">{loading ? "Loading…" : sub}</p>
      </div>
      <div className="pointer-events-none select-none hidden sm:flex items-center justify-center shrink-0 w-[94px] h-[84px]">
        <img
          src={image}
          alt=""
          aria-hidden
          className={`max-h-full max-w-full object-contain opacity-95 ${imgClass ?? ""}`}
        />
      </div>
    </div>
  );
}

/* ---------- Table row ---------- */

// One project per row, with its schedule bucketed into the money columns.
function PaymentRow({ p, index, onOpen }: {
  p: PaymentRowData; index: number; onOpen: () => void;
}) {
  // progress_percent from GET /projects — the same number the projects list and
  // project detail page show.
  const pct = p.progress;
  const hasProgress = pct !== undefined;
  // Zebra stripe on cells: border-separate will not paint a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;

  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        <div className="inline-flex items-center gap-2 flex-wrap">
          <span className="font-medium text-white">{p.name}</span>
          {p.isDemo && <DemoProjectTag />}
        </div>
      </Td>
      {/* Capped and clipped: a long name would otherwise stretch the column past
          the money ones. title= shows it whole on hover. */}
      <Td className={cell}>
        <span className="block max-w-[160px] truncate text-white/85" title={p.customerName ?? undefined}>
          {p.customerName?.trim() || "—"}
        </span>
      </Td>
      <Td className={`${cell} whitespace-nowrap text-white/85 tabular-nums`}>{inr(p.totalBudget)}</Td>
      <Td className={`${cell} whitespace-nowrap text-[#22C55E] tabular-nums`}>{inr(p.amountPaid)}</Td>
      {/* Zero pending means fully collected, so it reads plain rather than as a
          missing value. */}
      <Td className={`${cell} whitespace-nowrap tabular-nums ${p.pending > 0 ? "text-white/70" : "text-white/40"}`}>
        {inr(p.pending)}
      </Td>
      <Td className={cell}>
        <span className="flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.09]">
            <span
              className="block h-full rounded-full bg-gradient-to-r from-[#C8953C] to-[#F5C77E]"
              style={{ width: hasProgress ? `${Math.min(100, Math.max(0, pct))}%` : "0%" }}
            />
          </span>
          <span className={`w-9 shrink-0 text-right text-[11px] font-semibold tabular-nums ${hasProgress ? "text-white/70" : "text-white/40"}`}>
            {hasProgress ? `${Math.round(pct)}%` : "—"}
          </span>
        </span>
      </Td>
      <Td className={`${cell} pr-5`}>
        <span className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpen}
            aria-label={`View ${p.name} payments`}
            title="View schedule"
            className="p-1 text-[#C9A24D] transition-colors hover:text-[#F5C77E] cursor-pointer"
          >
            <Eye className="size-4" />
          </button>
        </span>
      </Td>
    </tr>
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
          className="absolute left-0 top-[calc(100%+6px)] z-[80] w-full min-w-[110px] overflow-hidden rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]"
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
  return <td className={`px-3 py-4 align-middle ${className}`}>{children}</td>;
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

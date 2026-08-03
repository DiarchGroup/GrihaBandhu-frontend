"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search, SlidersHorizontal, RotateCcw, Loader2, X,
  ChevronDown, ChevronLeft, ChevronRight, Check, Eye, Pencil, Trash2,
} from "lucide-react";
import { fetchProjects } from "@/lib/projects";
import { toTeamMembers, rollup, TEAM_ROLES, type TeamMember } from "./team-data";
import AddUserModal from "./AddUserModal";

const PAGE_SIZE = 5;

export default function TeamView() {
  const router = useRouter();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [projectOptions, setProjectOptions] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      const list = await fetchProjects();
      if (!active) return;
      setProjectOptions(list.map((p) => ({ id: p.id, name: p.name })));
      setMembers(list.flatMap((p, i) => toTeamMembers(p, i)));
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const role = roleFilter.toLowerCase();
    return members.filter((m) => {
      const matchesQuery =
        !q ||
        [m.projectName, m.customerName, m.manager, m.role, m.email].some((v) =>
          v?.toLowerCase().includes(q),
        );
      const matchesRole = !role || m.role.toLowerCase() === role;
      return matchesQuery && matchesRole;
    });
  }, [members, query, roleFilter]);

  const totals = useMemo(() => rollup(filtered), [filtered]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const resetAll = () => { setQuery(""); setRoleFilter(""); setPage(1); };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Teams
        </h1>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="h-11 shrink-0 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_20px_rgba(200,149,60,0.35)] transition-all hover:brightness-110 cursor-pointer"
        >
          + Add new user
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total projects" value={String(totals.projects)} sub="Across all projects" image="/team-folder-documents.webp" />
        <StatCard label="Total teams" value={String(totals.teams)} sub="Across all projects" image="/team-notebook.webp" />
        {/* These two read larger than the others at equal height, so they get
            a smaller cap. */}
        <StatCard label="Number of managers" value={String(totals.managers)} sub="Assigned across projects" image="/team-member-card.webp" imageClass="max-h-[68px]" />
        <StatCard label="Total roles" value={String(totals.roles)} sub="Distinct roles in use" image="/team-avatar-tile.webp" imageClass="max-h-[68px]" />
      </div>

      {/* Filter bar — same gold capsule as the projects/payments pages. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <FilterSelect
          icon={<SlidersHorizontal className="size-3.5" strokeWidth={1.75} />}
          value={roleFilter}
          onChange={(v) => { setRoleFilter(v); setPage(1); }}
          placeholder="Status"
          options={[...TEAM_ROLES]}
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
          disabled={!query && !roleFilter}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Teams</h2>
        </header>

        {/* Height follows the data, capped so long lists scroll internally. */}
        <div className="no-scrollbar max-h-[420px] overflow-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Project</Th>
                <Th>Customer name</Th>
                <Th>Manager</Th>
                <Th>Role</Th>
                <Th>Progress</Th>
                <Th>Email</Th>
                <Th>Phone number</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading teams…</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={8} className="py-14 text-center text-sm text-white/45">
                  {query || roleFilter ? "No members match your filters." : "No team members found."}
                </td></tr>
              ) : (
                pageRows.map((m, i) => (
                  <MemberRow
                    key={m.id}
                    m={m}
                    index={i}
                    onOpen={() => router.push(`/admin-team/${encodeURIComponent(m.projectId)}`)}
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

      <AddUserModal
        open={addOpen}
        projects={projectOptions}
        onClose={() => setAddOpen(false)}
        onSubmit={(u) => {
          // No members endpoint yet — prepend the new row to the local list so
          // the form's result is visible. Lost on reload.
          const project = projectOptions.find((p) => p.id === u.projectId);
          setMembers((prev) => [
            {
              id: `local-${u.email}-${prev.length}`,
              projectId: u.projectId,
              projectName: project?.name ?? "—",
              customerName: "—",
              manager: u.name,
              role: u.role as TeamMember["role"],
              progress: 0,
              email: u.email,
              phone: u.phone,
              location: u.location,
            },
            ...prev,
          ]);
          setPage(1);
        }}
      />
    </div>
  );
}

/* ---------- Table row ---------- */

function MemberRow({ m, index, onOpen }: { m: TeamMember; index: number; onOpen: () => void }) {
  // Zebra stripe on cells: border-separate won't paint a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  const color = m.progress >= 80 ? "bg-[#22C55E]" : m.progress >= 50 ? "bg-[#F97316]" : "bg-[#EF4444]";
  const text = m.progress >= 80 ? "text-[#22C55E]" : m.progress >= 50 ? "text-[#F97316]" : "text-[#EF4444]";
  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        <span className="font-medium text-white">{m.projectName}</span>
      </Td>
      <Td className={`${cell} text-white/85`}>{m.customerName}</Td>
      <Td className={`${cell} text-white/85`}>{m.manager}</Td>
      <Td className={`${cell} text-white/70`}>{m.role}</Td>
      <Td className={cell}>
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-[70px] shrink-0 overflow-hidden rounded-full bg-white/[0.09]">
            <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, m.progress))}%` }} />
          </span>
          <span className={`text-[11px] font-semibold tabular-nums ${text}`}>{m.progress}%</span>
        </span>
      </Td>
      <Td className={`${cell} max-w-[180px] truncate text-white/70`}>{m.email}</Td>
      <Td className={`${cell} whitespace-nowrap text-white/85`}>{m.phone}</Td>
      <Td className={`${cell} pr-5`}>
        <span className="flex items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={onOpen}
            aria-label={`View ${m.manager}`}
            title="View team"
            className="p-1 text-[#C77DFF] transition-colors hover:text-[#E0AAFF] cursor-pointer"
          >
            <Eye className="size-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Edit ${m.manager}`}
            title="Edit"
            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Remove ${m.manager}`}
            title="Remove"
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

function StatCard({ label, value, sub, image, imageClass = "max-h-[88px]" }: {
  label: string; value: string; sub: string; image: string; imageClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-4 py-4">
      <div className="min-w-0">
        <p className="text-[12px] text-white/60">{label}</p>
        <p className="mt-1.5 font-[Canela,serif] text-[26px] font-bold leading-none text-white! tabular-nums">{value}</p>
        <p className="mt-2 text-[11px] text-white/40">{sub}</p>
      </div>
      <img
        src={image}
        alt=""
        aria-hidden
        className={`pointer-events-none w-auto shrink-0 select-none object-contain ${imageClass}`}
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

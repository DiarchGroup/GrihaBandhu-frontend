"use client";

import { useRouter } from "next/navigation";
import {
  ChevronRight, ChevronLeft, User, Phone,
  Home, CalendarDays, CircleDollarSign,
} from "lucide-react";
import { HeroStat, HeroProgressCard } from "../../orgadmin-projects/_components/detail/shared";
import {
  rollup, collectedFor, collectedPercent, inr, formatDate,
  STATUS_META, type PaymentProject, type InstallmentStatus,
} from "./payments-data";

export default function ProjectPaymentsView({ project }: { project: PaymentProject }) {
  const router = useRouter();

  const r = rollup(project.installments);
  const collected = collectedFor(project);
  const pct = collectedPercent(project);
  const plural = (n: number) => `${n} installment${n === 1 ? "" : "s"}`;

  return (
    <section className="flex flex-1 flex-col gap-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => router.push("/orgadmin-payments")}
          className="inline-flex items-center gap-1.5 font-medium text-[#C9A24D] transition-colors hover:text-[#E5C158] cursor-pointer"
        >
          <ChevronLeft className="size-3.5" /> Payment
        </button>
        <ChevronRight className="size-3.5 text-white/30" />
        <span className="truncate font-medium text-white/70">{project.name}</span>
      </nav>

      {/* Hero — mirrors the project detail header */}
      <div className="flex flex-col gap-3">
        <h1 className="truncate font-[Canela,serif] text-[24px] font-bold leading-none tracking-tight text-white! lg:text-[28px]">
          {project.name}
        </h1>

        {/* Who the project is for and how to reach them — same treatment as the
            project detail header. Customer comes from GET /projects; the phone
            from the client's member record. */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {project.customerName?.trim() && (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-white">
              <User className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2} />
              {project.customerName.trim()}
            </span>
          )}
          {/* A real number is tappable; the placeholder stands in when the client
              has no phone on record, matching the project detail header. */}
          {project.customerPhone?.trim() ? (
            <a
              href={`tel:${project.customerPhone.trim()}`}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-white/60 transition-colors hover:text-white"
            >
              <Phone className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
              {project.customerPhone.trim()}
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-white/60">
              <Phone className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
              XXXXXXXXXX
            </span>
          )}
        </div>

        <div className="mt-1 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={project.progress} note="On Schedule" />
          <HeroStat label="Days on site" value={String(project.daysOnSite)} icon={<Home className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Days left" value={String(project.daysLeft)} icon={<CalendarDays className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Amount paid" value={inr(project.amountPaid)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Total budget" value={inr(project.totalBudget)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
        </div>
      </div>

      {/* Payments sub-header, add action, and the rollup strip */}
      <section className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-5 py-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-[Canela,serif] text-[17px] font-bold text-white!">Project payments</h2>
            <p className="mt-1 text-[12.5px] text-white/50">Payment schedule for this project</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MiniStat tone="plain" label="Total collected" value={inr(collected)} sub={pct !== undefined ? `${pct}% of the schedule` : "No schedule"} image="/admin/payment-invoice-clock.webp" />
          <MiniStat tone="amber" label="Due now" value={inr(r.dueNow)} sub={plural(r.dueCount)} image="/admin/payment-wallet-cards.webp" />
          <MiniStat tone="green" label="Upcoming" value={inr(r.upcoming)} sub={plural(r.upcomingCount)} image="/admin/payment-wallet-cash.webp" />
          <MiniStat tone="red" label="Overdue" value={inr(r.overdue)} sub={r.overdueCount ? plural(r.overdueCount) : "No overdue"} image="/admin/payment-wallet-alert.webp" />
        </div>
      </section>

      {/* Installments table */}
      <div className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Installments</h2>
        </header>
        {/* Height follows the data, capped so long schedules scroll internally. */}
        <div className="no-scrollbar max-h-[520px] overflow-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Installments</Th>
                <Th>Due date</Th>
                <Th>Amount</Th>
                <Th>Paid date</Th>
                <Th className="rounded-r-xl pr-5">Status</Th>
              </tr>
            </thead>
            <tbody>
              {project.installments.length === 0 ? (
                <tr><td colSpan={5} className="py-12 text-center text-sm text-white/45">No installments yet.</td></tr>
              ) : (
                project.installments.map((it, i) => {
                  // Zebra stripe on cells: border-separate won't paint a <tr> background.
                  const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
                  return (
                    <tr key={it.id} className="group text-[12.5px]">
                      <Td className={`${cell} pl-5`}>
                        <span className="font-medium text-white">{it.title}</span>
                      </Td>
                      <Td className={`${cell} whitespace-nowrap text-white/70`}>{formatDate(it.dueDate)}</Td>
                      <Td className={`${cell} font-semibold text-white/85`}>{inr(it.amount)}</Td>
                      <Td className={`${cell} whitespace-nowrap text-white/70`}>{it.paidDate ? formatDate(it.paidDate) : "–"}</Td>
                      <Td className={`${cell} pr-5`}><StatusBadge status={it.status} /></Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </section>
  );
}

/* ---------- Small presentational pieces ---------- */

const TONES = {
  plain: "text-white", amber: "text-[#F0B429]", green: "text-[#22C55E]", red: "text-[#F04438]",
} as const;

function MiniStat({
  tone, label, value, sub, image,
}: {
  tone: keyof typeof TONES; label: string; value: string; sub: string; image: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] p-3.5 sm:px-4 sm:py-4">
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] sm:text-[12px] text-white/60 leading-tight">{label}</p>
        <p className={`mt-1.5 font-[Canela,serif] text-[18px] sm:text-[22px] md:text-[24px] font-bold leading-tight tabular-nums ${TONES[tone]}`}>{value}</p>
        <p className="mt-1.5 text-[10.5px] sm:text-[11px] text-white/40 leading-tight">{sub}</p>
      </div>
      <img
        src={image}
        alt=""
        aria-hidden
        className="pointer-events-none hidden sm:block max-h-[88px] w-auto max-w-[45%] shrink-0 select-none object-contain"
      />
    </div>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}

const DARK_STATUS: Record<InstallmentStatus, string> = {
  paid: "text-[#22C55E]",
  due: "text-[#F04438]",
  upcoming: "text-[#F0B429]",
  overdue: "text-[#F04438]",
};

function StatusBadge({ status }: { status: InstallmentStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${DARK_STATUS[status]}`}>
      <span className="size-1 shrink-0 rounded-full bg-current" />
      {STATUS_META[status].label}
    </span>
  );
}

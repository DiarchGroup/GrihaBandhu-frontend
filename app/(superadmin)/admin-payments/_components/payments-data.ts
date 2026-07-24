import type { Project } from "@/lib/projects";

// FNV-1a hash → non-negative int. Same seeding used elsewhere so a project's
// generated schedule is stable across renders.
function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export type InstallmentStatus = "paid" | "due" | "upcoming" | "overdue";

export type Installment = {
  id: string;
  title: string;
  dueDate: string; // ISO
  amount: number;
  status: InstallmentStatus;
  paidDate?: string; // ISO, set when paid
};

export type PaymentProject = {
  id: string;
  name: string;
  code: string; // e.g. PRJ-1001
  location?: string;
  organization: string;
  status: string;
  progress: number; // 0–100
  daysOnSite: number;
  daysLeft: number;
  amountPaid: number;
  startDate: string; // ISO
  endDate: string; // ISO
  totalBudget: number;
  installments: Installment[];
};

const STAGES = [
  "Booking Advance",
  "Foundation Complete",
  "Structure Complete",
  "Brickwork Complete",
  "Finishing Stage",
  "Handover",
];

// Weight of each stage in the total budget (sums to 1).
const WEIGHTS = [0.12, 0.17, 0.12, 0.22, 0.24, 0.13];

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Build a deterministic 6-installment schedule spread across the project window.
// "Reference today" is fixed (see NOW) so status is stable and not time-of-day dependent.
const NOW = new Date("2026-07-23");

function scheduleFor(p: PaymentProject): Installment[] {
  const seed = seedFrom(p.id || p.name);
  const start = new Date(p.startDate).getTime();
  const end = new Date(p.endDate).getTime();
  const span = Math.max(end - start, 1);

  return STAGES.map((title, i): Installment => {
    const t = start + (span * (i + 0.5)) / STAGES.length;
    const due = new Date(t);
    const amount = Math.round((p.totalBudget * WEIGHTS[i]) / 10000) * 10000;

    let status: InstallmentStatus;
    let paidDate: string | undefined;
    const dueMs = due.getTime();
    const nowMs = NOW.getTime();
    const DAY = 86400000;

    if (dueMs < nowMs - 7 * DAY) {
      // Past due — mostly paid, but let one land as overdue for realism.
      const overdue = (seed + i) % 5 === 0;
      status = overdue ? "overdue" : "paid";
      if (status === "paid") {
        const pd = new Date(dueMs + ((seed + i) % 4) * DAY);
        paidDate = iso(pd);
      }
    } else if (dueMs <= nowMs + 21 * DAY) {
      status = "due";
    } else {
      status = "upcoming";
    }

    return { id: `${p.id}-${i}`, title, dueDate: iso(due), amount, status, paidDate };
  });
}

// Turn a real Project into a payment project with a generated schedule.
export function toPaymentProject(p: Project, index: number): PaymentProject {
  const seed = seedFrom(p.id || p.name);
  const budget = p.totalBudgetInr ?? 15000000 + (seed % 25) * 1000000;
  // Derive a plausible 1-year window if the backend doesn't carry dates.
  const startYear = 2026;
  const startMonth = seed % 6; // Jan–Jun
  const start = new Date(startYear, startMonth, 1);
  const end = new Date(startYear, startMonth + 11, 28);

  // Days elapsed / remaining within the derived window, relative to NOW.
  const DAY = 86400000;
  const daysOnSite = p.daysOnSite ?? Math.max(0, Math.round((NOW.getTime() - start.getTime()) / DAY));
  const daysLeft = p.daysRemaining ?? Math.max(0, Math.round((end.getTime() - NOW.getTime()) / DAY));

  const base: PaymentProject = {
    id: p.id,
    name: p.name,
    code: `PRJ-${1001 + index}`,
    location: p.location,
    organization: "GrihaBandhu Organization",
    status: p.status ?? "Active",
    progress: p.progressPercent ?? 0,
    daysOnSite,
    daysLeft,
    amountPaid: p.amountPaidInr ?? 0,
    startDate: iso(start),
    endDate: iso(end),
    totalBudget: budget,
    installments: [],
  };
  base.installments = scheduleFor(base);
  // Fill progress/amountPaid from the generated schedule when the backend
  // didn't provide them, so the hero mirrors the installments below.
  if (p.progressPercent === undefined) base.progress = progressPercent(base);
  if (p.amountPaidInr === undefined) base.amountPaid = collectedFor(base);
  return base;
}

export type Rollup = {
  collected: number;
  dueNow: number;
  upcoming: number;
  overdue: number;
  dueCount: number;
  upcomingCount: number;
  overdueCount: number;
};

export function rollup(installments: Installment[]): Rollup {
  const r: Rollup = {
    collected: 0, dueNow: 0, upcoming: 0, overdue: 0,
    dueCount: 0, upcomingCount: 0, overdueCount: 0,
  };
  for (const it of installments) {
    if (it.status === "paid") r.collected += it.amount;
    else if (it.status === "due") { r.dueNow += it.amount; r.dueCount++; }
    else if (it.status === "upcoming") { r.upcoming += it.amount; r.upcomingCount++; }
    else if (it.status === "overdue") { r.overdue += it.amount; r.overdueCount++; }
  }
  return r;
}

export function collectedFor(p: PaymentProject): number {
  return p.installments.filter((i) => i.status === "paid").reduce((s, i) => s + i.amount, 0);
}

export function progressPercent(p: PaymentProject): number {
  if (p.totalBudget <= 0) return 0;
  return Math.min(100, Math.round((collectedFor(p) / p.totalBudget) * 100));
}

// Compact Indian-format currency, e.g. ₹1,26,00,000.
export function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export const STATUS_META: Record<InstallmentStatus, { label: string; cls: string }> = {
  paid: { label: "Paid", cls: "bg-[#ECFDF5] text-[#059669] ring-[#C7EDD9]" },
  due: { label: "Due Now", cls: "bg-[#FEF6E7] text-[#B45309] ring-[#FBE2C0]" },
  upcoming: { label: "Upcoming", cls: "bg-[#EFF5FF] text-[#2563EB] ring-[#DCE9FE]" },
  overdue: { label: "Overdue", cls: "bg-[#FEF2F2] text-[#DC2626] ring-[#FBD5D5]" },
};

import type { PaymentInstallment, Project } from "@/lib/projects";

export type InstallmentStatus = "paid" | "due" | "upcoming" | "overdue";

export type Installment = {
  id: string;
  title: string;
  dueDate: string; // as sent by the API (a label, not necessarily ISO)
  amount: number;
  status: InstallmentStatus;
  paidDate?: string; // ISO, set when paid
};

export type PaymentProject = {
  id: string;
  name: string;
  location?: string;
  // customer_name from GET /projects; undefined when it sends none.
  customerName?: string;
  // GET /projects has no phone field — this comes from the client's project
  // member record, so it stays unset until that resolves.
  customerPhone?: string;
  organization: string;
  status: string;
  // 0-100 from the API; undefined when it sends none.
  progress?: number;
  daysOnSite: number;
  daysLeft: number;
  amountPaid: number;
  startDate: string;
  endDate: string;
  totalBudget: number;
  installments: Installment[];
};

// GET /payments sends Paid/Due/Locked, which the client reader narrows to
// paid/due/upcoming. "overdue" is a UI-only state with no backend equivalent, so
// nothing maps to it — it stays in the union for the store's saved edits.
function toInstallment(row: PaymentInstallment, projectId: string, i: number): Installment {
  return {
    id: row.id ?? `${projectId}-${i}`,
    title: row.title,
    dueDate: row.date,
    amount: row.amount,
    status: row.status,
  };
}

// Build the payment project from the project record and its real schedule.
export function toPaymentProject(
  p: Project,
  schedule: PaymentInstallment[]
): PaymentProject {
  const installments = schedule.map((row, i) => toInstallment(row, p.id, i));
  const scheduleTotal = installments.reduce((s, it) => s + it.amount, 0);

  const base: PaymentProject = {
    id: p.id,
    name: p.name,
    location: p.location,
    customerName: p.customerName,
    organization: "GrihaBandhu Organization",
    status: p.status ?? "Active",
    // progress_percent as GET /projects sends it. undefined means unknown, so
    // the UI can show a dash instead of an authoritative-looking 0%.
    progress: p.progressPercent,
    daysOnSite: p.daysOnSite ?? 0,
    daysLeft: p.daysRemaining ?? 0,
    amountPaid: p.amountPaidInr ?? 0,
    // The project record carries no dates, and the schedule's are labels rather
    // than parseable dates — so there's no window to show.
    startDate: "",
    endDate: "",
    // Prefer the project's budget; the schedule total stands in when it's absent.
    totalBudget: p.totalBudgetInr ?? scheduleTotal,
    installments,
  };

  // Only the money figure falls back to the schedule. `progress` stays the
  // API's construction percent — deriving it from collections would make this
  // page disagree with the projects list and the project detail page.
  if (p.amountPaidInr === undefined) base.amountPaid = collectedFor(base);
  return base;
}

type Rollup = {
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

// Total of every milestone in the schedule. This is the denominator for the
// collected share — NOT total_budget_inr, which comes from the project record and
// routinely disagrees with the schedule's own total.
export function scheduleTotalFor(p: PaymentProject): number {
  return p.installments.reduce((s, i) => s + i.amount, 0);
}

// Share of the schedule collected so far. Measured against the schedule it sums,
// so the figure stays internally consistent: paid + due + upcoming = 100%.
// Returns undefined for an empty schedule — there's no share to state.
export function collectedPercent(p: PaymentProject): number | undefined {
  const total = scheduleTotalFor(p);
  if (total <= 0) return undefined;
  return Math.min(100, Math.round((collectedFor(p) / total) * 100));
}

// Compact Indian-format currency, e.g. ₹1,26,00,000.
export function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

// Dates arrive as backend labels ("Week 4", "15 Mar 2026"), so a real date is
// reformatted and anything else passes through unchanged.
export function formatDate(value?: string): string {
  if (!value || value.trim() === "") return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export const STATUS_META: Record<InstallmentStatus, { label: string; cls: string }> = {
  paid: { label: "Paid", cls: "bg-[#ECFDF5] text-[#059669] ring-[#C7EDD9]" },
  due: { label: "Due Now", cls: "bg-[#FEF6E7] text-[#B45309] ring-[#FBE2C0]" },
  upcoming: { label: "Upcoming", cls: "bg-[#EFF5FF] text-[#2563EB] ring-[#DCE9FE]" },
  overdue: { label: "Overdue", cls: "bg-[#FEF2F2] text-[#DC2626] ring-[#FBD5D5]" },
};

import { useMemo } from "react";

type MilestoneStatus = "completed" | "in-progress" | "pending";
export type Milestone = { title: string; date: string; status: MilestoneStatus };

// All optional: the backend's team shape is unconfirmed.
export type TeamMember = {
  role?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type ProjectModel = ReturnType<typeof buildModel>;

// Missing fields stay null so the UI can omit the row rather than invent a value.
function buildModel(p: any) {
  const totalBudget = num(p.totalBudgetInr ?? p.totalBudget);
  const amountPaid = num(p.amountPaidInr ?? p.amountPaid);
  const budgetRemaining =
    num(p.budgetRemainingInr ?? p.budgetRemaining) ??
    (totalBudget !== null && amountPaid !== null ? Math.max(0, totalBudget - amountPaid) : null);

  return {
    name: str(p.projectName ?? p.name),
    projectId: str(p.id),
    customer: str(p.customerName ?? p.customer),
    location: str(p.location),
    status: str(p.status),
    alert: str(p.alertText),
    lastUpdated: formatTimestamp(p.lastUpdatedAt),
    progress: num(p.progressPercent ?? p.progress),
    daysOnSite: num(p.daysOnSite),
    daysLeft: num(p.daysRemaining ?? p.daysLeft),
    totalBudget,
    amountPaid,
    budgetRemaining,
    liveCameraCount: num(p.liveCameraCount),
    materialsCatalogCount: num(p.materialsCatalogCount),
    team: (Array.isArray(p.team) ? p.team : []) as TeamMember[],
    milestones: (Array.isArray(p.milestones) ? p.milestones : []) as Milestone[],
  };
}

export function useProjectModel(p: any): ProjectModel {
  return useMemo(() => buildModel(p), [p]);
}

function str(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// "2026-08-03 13:57:51.017991+05:30" → "3 Aug 2026, 1:57 pm".
function formatTimestamp(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  const d = new Date(s.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// INR with Indian grouping.
export function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

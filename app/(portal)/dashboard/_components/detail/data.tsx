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
  const totalBudget = num(p.totalBudgetInr ?? p.totalBudget ?? p.total_budget);
  const amountPaid = num(p.amountPaidInr ?? p.amountPaid ?? p.amount_paid);
  const budgetRemaining =
    num(p.budgetRemainingInr ?? p.budgetRemaining ?? p.budget_remaining) ??
    (totalBudget !== null && amountPaid !== null ? Math.max(0, totalBudget - amountPaid) : null);

  const progress = num(p.progress_percent ?? p.progressPercent ?? p.progress);

  return {
    projectId: str(p.projectId ?? p.project_id ?? p.id),
    name: str(p.projectName ?? p.name ?? p.project_name),
    customer: str(p.customerName ?? p.customer ?? p.customer_name),
    location: str(p.location),
    // Never fall back to alert_text here — that string is a multi-sentence
    // site note and overflows the hero badge. Alerts render in their own row.
    status:
      str(p.status ?? p.current_stage ?? p.project_status) ??
      stageFromProgress(progress),
    alert: str(p.alertText ?? p.alert_text),
    lastUpdated: formatTimestamp(p.lastUpdatedAt ?? p.last_updated_at ?? p.updated_at),
    progress,
    daysOnSite: num(p.daysOnSite ?? p.days_on_site),
    daysLeft: num(p.daysRemaining ?? p.daysLeft ?? p.days_remaining),
    totalBudget,
    amountPaid,
    budgetRemaining,
    liveCameraCount: num(p.liveCameraCount ?? p.live_camera_count),
    materialsCatalogCount: num(p.materialsCatalogCount ?? p.materials_catalog_count),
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

/** Short stage label when the API has no status field (projects table often doesn't). */
function stageFromProgress(progress: number | null): string | null {
  if (progress === null) return "Active";
  if (progress <= 0) return "Not started";
  if (progress < 25) return "Foundation";
  if (progress < 50) return "Structure";
  if (progress < 75) return "Finishing";
  if (progress < 100) return "Handover prep";
  return "Completed";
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

import { useMemo } from "react";
import { formatTimestamp } from "@/lib/format-timestamp";
import { derivedDays, totalDurationDays } from "@/lib/schedule";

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

function buildModel(p: any) {
  const root = p?.project ?? p ?? {};
  const totalBudget = num(
    root.totalBudgetInr ??
    root.totalBudget ??
    root.total_budget ??
    root.total_budget_inr ??
    root.budget ??
    p?.totalBudgetInr ??
    p?.totalBudget ??
    p?.total_budget ??
    p?.total_budget_inr ??
    p?.budget
  );
  const amountPaid = num(
    root.amountPaidInr ??
    root.amountPaid ??
    root.amount_paid ??
    root.amount_paid_inr ??
    root.paidAmount ??
    root.paid_amount ??
    p?.amountPaidInr ??
    p?.amountPaid ??
    p?.amount_paid ??
    p?.amount_paid_inr ??
    p?.paidAmount ??
    p?.paid_amount ??
    0
  );
  const budgetRemaining =
    num(
      root.budgetRemainingInr ??
      root.budgetRemaining ??
      root.budget_remaining ??
      p?.budgetRemainingInr ??
      p?.budgetRemaining ??
      p?.budget_remaining
    ) ??
    (totalBudget !== null && amountPaid !== null ? Math.max(0, totalBudget - amountPaid) : null);

  const progress = num(
    root.progress_percent ??
    root.progressPercent ??
    root.progress ??
    p?.progress_percent ??
    p?.progressPercent ??
    p?.progress
  );

  const startDate = str(root.startDate ?? root.start_date ?? p?.startDate ?? p?.start_date);
  const endDate = str(root.endDate ?? root.end_date ?? p?.endDate ?? p?.end_date);
  const derived = derivedDays(startDate ?? undefined, endDate ?? undefined);

  const rawProjectName = str(
    root.projectName ??
    root.name ??
    root.project_name ??
    root.title ??
    p?.projectName ??
    p?.name ??
    p?.project_name ??
    p?.title ??
    p?.project?.projectName ??
    p?.project?.name ??
    p?.project?.project_name
  );
  const formattedProjectName = rawProjectName
    ? rawProjectName.trim().charAt(0).toUpperCase() + rawProjectName.trim().slice(1)
    : "Untitled Project";

  return {
    projectId: str(root.projectId ?? root.project_id ?? root.id ?? p?.projectId ?? p?.project_id ?? p?.id),
    name: formattedProjectName,
    customer: str(
      root.customerName ??
      root.customer ??
      root.customer_name ??
      root.clientName ??
      root.client_name ??
      root.client ??
      p?.customerName ??
      p?.customer ??
      p?.customer_name ??
      p?.clientName ??
      p?.client_name ??
      p?.client ??
      p?.project?.customerName ??
      p?.project?.customer ??
      p?.project?.customer_name
    ),
    location: str(
      root.location ??
      root.siteLocation ??
      root.site_location ??
      root.city ??
      p?.location ??
      p?.siteLocation ??
      p?.site_location ??
      p?.city ??
      p?.project?.location ??
      p?.project?.siteLocation ??
      p?.project?.site_location
    ),
    // Never fall back to alert_text here — that string is a multi-sentence
    // site note and overflows the hero badge. Alerts render in their own row.
    status:
      str(root.status ?? root.current_stage ?? root.project_status ?? p?.status ?? p?.current_stage ?? p?.project_status) ??
      stageFromProgress(progress),
    alert: str(root.alertText ?? root.alert_text ?? p?.alertText ?? p?.alert_text),
    lastUpdated: formatTimestamp(root.lastUpdatedAt ?? root.last_updated_at ?? root.updated_at ?? p?.lastUpdatedAt ?? p?.last_updated_at ?? p?.updated_at),
    progress,
    // Recomputed from the dates so the figure is right for today.
    daysOnSite: derived?.daysOnSite ?? num(root.daysOnSite ?? root.days_on_site ?? p?.daysOnSite ?? p?.days_on_site),
    daysLeft: derived?.daysRemaining ?? num(root.daysRemaining ?? root.daysLeft ?? root.days_remaining ?? p?.daysRemaining ?? p?.daysLeft ?? p?.days_remaining),
    startDate,
    endDate,
    durationDays:
      num(root.totalDurationDays ?? root.total_duration_days ?? p?.totalDurationDays ?? p?.total_duration_days) ??
      totalDurationDays(startDate ?? undefined, endDate ?? undefined),
    totalBudget: totalBudget ?? (amountPaid !== null && amountPaid > 0 ? amountPaid : 0),
    amountPaid: amountPaid ?? 0,
    budgetRemaining,
    liveCameraCount: num(root.liveCameraCount ?? root.live_camera_count ?? p?.liveCameraCount ?? p?.live_camera_count),
    materialsCatalogCount: num(root.materialsCatalogCount ?? root.materials_catalog_count ?? p?.materialsCatalogCount ?? p?.materials_catalog_count),
    team: (Array.isArray(root.team) ? root.team : Array.isArray(p?.team) ? p.team : []) as TeamMember[],
    milestones: (Array.isArray(root.milestones) ? root.milestones : Array.isArray(p?.milestones) ? p.milestones : [] as unknown[]).map(toMilestone) as Milestone[],
  };
}

// The backend stores "Done" | "Active" | "Upcoming" with a free-text
// date_label; older payloads used the lowercase trio and `date`.
function toMilestone(raw: any): Milestone {
  const key = String(raw?.status ?? "").toLowerCase();
  return {
    title: str(raw?.title) ?? "Untitled milestone",
    date: str(raw?.date ?? raw?.dateLabel ?? raw?.date_label) ?? "",
    status:
      key === "done" || key === "completed" || key === "complete" ? "completed"
      : key === "active" || key === "in-progress" || key === "in progress" ? "in-progress"
      : "pending",
  };
}

export type PaymentDue = { label: string; amount: number | null; date: string | null };

// GET /projects/:id/payments → { milestones, paidTotal, scheduleTotal, dueMilestone }.
export function toPaymentDue(raw: unknown): PaymentDue | null {
  const root: any = (raw as any)?.data ?? raw;
  const list: any[] = Array.isArray(root?.milestones) ? root.milestones : [];
  const due = root?.dueMilestone ?? list.find(ms => ms?.status === "Due");
  const label = str(due?.label);
  if (!label) return null;
  return {
    label,
    amount: num(due.amountInr ?? due.amount_inr ?? due.amount),
    date: str(due.date ?? due.dateLabel ?? due.date_label),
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

// INR with Indian grouping.
export function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

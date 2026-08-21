import { backendGet } from "@/lib/server/backend";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { ok, handleApiError } from "@/lib/server/http";
import { derivedDays, totalDurationDays } from "@/lib/schedule";

// Hardcoded; swap for the authenticated user's project id once the backend exposes it on /me.
const PROJECT_ID = "project_grihabandhu_test";

type ProjectSummary = {
  project: {
    id: string;
    customerName: string;
    projectName: string;
    location: string;
    progressPercent: number;
    daysOnSite: number;
    daysRemaining: number;
    amountPaidInr: number;
    totalBudgetInr: number;
    lastUpdatedAt: string;
    alertText: string;
    // Present once the project has a schedule; null when it has none.
    startDate: string | null;
    endDate: string | null;
    totalDurationDays: number | null;
  };
  milestones: Array<{ title: string; date: string; status: string }>;
  team: Array<{ id: string; initials: string; name: string; role: string; phone: string }>;
  metrics: {
    overallProgress: string;
    daysOnSite: string;
    amountPaid: string;
    totalBudget: string;
    catalogSkus: number;
  };
};

function pick(obj: any, keys: string[], fallback: any = undefined) {
  if (!obj || typeof obj !== "object") return fallback;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return fallback;
}

function nullableStr(v: any): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

function nullableNum(v: any): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function num(v: any, fallback = 0): number {
  const n = typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function initialsFrom(name: string): string {
  return (name || "")
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .filter(Boolean)
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function toProjectSummary(raw: any, fallbackName: string): ProjectSummary {
  const root = raw?.data ?? raw ?? {};
  const proj = root.project ?? root;

  const progressPercent = num(pick(proj, ["progressPercent", "progress_percent", "progress"]), 0);
  const startDate = nullableStr(pick(proj, ["startDate", "start_date"]));
  const endDate = nullableStr(pick(proj, ["endDate", "end_date"]));
  // Recomputed as a fallback for a payload carrying dates but stale counts;
  // without a schedule the stored values stand.
  const live = derivedDays(startDate ?? undefined, endDate ?? undefined);
  const daysOnSite = live
    ? live.daysOnSite
    : num(pick(proj, ["daysOnSite", "days_on_site", "elapsedDays"]), 0);
  const daysRemaining = live
    ? live.daysRemaining
    : num(pick(proj, ["daysRemaining", "days_remaining", "remainingDays"]), 0);
  const amountPaidInr = num(pick(proj, ["amountPaidInr", "amount_paid_inr", "amountPaid", "disbursed"]), 0);
  const totalBudgetInr = num(pick(proj, ["totalBudgetInr", "total_budget_inr", "totalBudget", "budget"]), 0);

  const rawMilestones: any[] = pick(root, ["milestones"], []) ?? [];
  const rawTeam: any[] = pick(root, ["team", "members"], []) ?? [];

  const metrics = root.metrics ?? {};

  return {
    project: {
      id: String(pick(proj, ["id", "projectId", "project_id"], PROJECT_ID)),
      customerName: String(pick(proj, ["customerName", "customer_name", "clientName"], fallbackName)),
      projectName: String(pick(proj, ["projectName", "project_name", "name"], "")),
      location: String(pick(proj, ["location", "city", "address"], "")),
      progressPercent,
      daysOnSite,
      daysRemaining,
      amountPaidInr,
      totalBudgetInr,
      lastUpdatedAt: String(pick(proj, ["lastUpdatedAt", "last_updated_at", "updatedAt"], "")),
      alertText: String(pick(proj, ["alertText", "alert_text", "alert"], "")),
      startDate,
      endDate,
      // Recomputed as a fallback if only the dates come through.
      totalDurationDays:
        nullableNum(pick(proj, ["totalDurationDays", "total_duration_days"])) ??
        totalDurationDays(startDate ?? undefined, endDate ?? undefined),
    },
    milestones: rawMilestones.map((m) => ({
      title: String(pick(m, ["title", "name", "label"], "")),
      date: String(pick(m, ["date", "date_label", "dateLabel"], "")),
      status: String(pick(m, ["status"], "upcoming")),
    })),
    team: rawTeam.map((t, i) => {
      const name = String(pick(t, ["name", "fullName"], ""));
      return {
        id: String(pick(t, ["id", "userId"], `team-${i}`)),
        initials: String(pick(t, ["initials"], initialsFrom(name))),
        name,
        role: String(pick(t, ["role", "title"], "")),
        phone: String(pick(t, ["phone", "phoneNumber"], "")),
      };
    }),
    metrics: {
      overallProgress: String(pick(metrics, ["overallProgress"], `${progressPercent}%`)),
      daysOnSite: String(pick(metrics, ["daysOnSite"], String(daysOnSite))),
      amountPaid: String(pick(metrics, ["amountPaid"], String(amountPaidInr))),
      totalBudget: String(pick(metrics, ["totalBudget"], String(totalBudgetInr))),
      catalogSkus: num(pick(metrics, ["catalogSkus", "catalog_skus"]), 0),
    },
  };
}

export async function GET() {
  try {
    const [user, raw] = await Promise.all([
      getAuthenticatedUser(),
      backendGet(`/api/v1/projects/${PROJECT_ID}/dashboard`),
    ]);
    const summary = toProjectSummary(raw, user?.name ?? "");

    if (user?.name) summary.project.customerName = user.name;

    return ok(summary);
  } catch (error) {
    return handleApiError(error);
  }
}

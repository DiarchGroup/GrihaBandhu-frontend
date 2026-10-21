export type InsightTone = "risk" | "warn" | "good" | "info";
export type Insight = { tone: InsightTone; title: string; detail: string };

type InsightInput = {
  progress: number | null;
  daysOnSite: number | null;
  daysLeft: number | null;
  durationDays: number | null;
  totalBudget?: number | null;
  amountPaid?: number | null;
  liveCameraCount: number | null;
  alert: string | null;
  milestones: { title: string; date: string; status: string }[];
  paymentDue?: { label: string; amount: number | null; date: string | null } | null;
  /** ISO day of the newest site log, when the caller has loaded them. */
  lastLogDate?: string | null;
};

export type Pace = { progress: number; elapsed: number; verdict: "behind" | "on" | "ahead" };

// Progress against the share of the schedule already used up.
export function schedulePace(m: Pick<InsightInput, "progress" | "daysOnSite" | "durationDays">): Pace | null {
  if (m.progress === null || m.daysOnSite === null || m.daysOnSite < 0 || !m.durationDays || m.durationDays <= 0) return null;
  const progress = Math.round(Math.min(100, Math.max(0, m.progress)));
  const elapsed = Math.min(100, Math.round((m.daysOnSite / m.durationDays) * 100));
  const gap = elapsed - progress;
  return { progress, elapsed, verdict: gap > 10 ? "behind" : gap < -5 ? "ahead" : "on" };
}

const PACE_TITLE = { behind: "Behind schedule", on: "On schedule", ahead: "Ahead of schedule" } as const;
const DAY_MS = 86_400_000;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// shortcut: fixed schedule thresholds; use a backend insights endpoint if project-specific rules are needed.
export function buildInsights(m: InsightInput, now: Date = new Date()): Insight[] {
  const out: Insight[] = [];
  const progress = m.progress === null ? null : Math.min(100, Math.max(0, m.progress));
  const done = progress !== null && progress >= 100;

  if (m.alert) out.push({ tone: "warn", title: "Site alert", detail: m.alert });

  if (!done && m.daysLeft !== null && m.daysLeft < 0) {
    out.push({
      tone: "risk",
      title: "Past end date",
      detail: `Planned handover was ${plural(-m.daysLeft, "day")} ago and the project is not complete.`,
    });
  } else if (!done) {
    const pace = schedulePace(m);
    if (pace) {
      out.push({
        tone: pace.verdict === "behind" ? "risk" : "good",
        title: PACE_TITLE[pace.verdict],
        detail: `${pace.progress}% complete with ${pace.elapsed}% of the schedule elapsed.`,
      });
    }
  }

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const overdue = m.milestones.filter(ms => {
    // Date labels are free text; "15 Aug" would parse into the wrong year.
    const hasDay = /^\d{4}-\d{2}-\d{2}$/.test(ms.date) || /^\d{1,2}\s+[A-Za-z]+\s+\d{4}$/.test(ms.date);
    const t = hasDay ? Date.parse(ms.date) : NaN;
    return ms.status !== "completed" && Number.isFinite(t) && t < today.getTime();
  });
  if (overdue.length > 0) {
    out.push({
      tone: "risk",
      title: `${plural(overdue.length, "milestone")} overdue`,
      detail: overdue.slice(0, 3).map(ms => ms.title).join(", ") + (overdue.length > 3 ? ` +${overdue.length - 3} more` : ""),
    });
  }

  if (progress !== null && m.totalBudget && m.totalBudget > 0 && m.amountPaid != null) {
    const paid = Math.round((m.amountPaid / m.totalBudget) * 100);
    if (paid - progress > 15) {
      out.push({
        tone: "warn",
        title: "Payments ahead of work",
        detail: `${paid}% of the budget is paid against ${Math.round(progress)}% completion.`,
      });
    }
  }

  if (m.paymentDue) {
    const { label, amount, date } = m.paymentDue;
    out.push({
      tone: "warn",
      title: "Payment due",
      detail: [label, amount === null ? null : `₹${amount.toLocaleString("en-IN")}`, date].filter(Boolean).join(" · "),
    });
  }

  if (!done && m.lastLogDate) {
    const days = Math.floor((now.getTime() - Date.parse(m.lastLogDate)) / DAY_MS);
    if (days >= 7) {
      out.push({
        tone: "warn",
        title: "Site updates have gone quiet",
        detail: `The last site log was posted ${plural(days, "day")} ago.`,
      });
    }
  }

  if (!done && m.liveCameraCount === 0) {
    out.push({
      tone: "info",
      title: "No live cameras",
      detail: "Connect a camera to view live site footage.",
    });
  }

  return out;
}

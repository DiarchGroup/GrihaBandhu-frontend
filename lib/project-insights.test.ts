import { describe, expect, it } from "vitest";
import { buildInsights } from "./project-insights";

const base = {
  progress: 40,
  daysOnSite: 161,
  daysLeft: 225,
  durationDays: 386,
  totalBudget: 1000,
  amountPaid: 400,
  liveCameraCount: 2,
  alert: null,
  milestones: [],
};
const now = new Date("2026-10-13T00:00:00Z");
const titles = (m: Parameters<typeof buildInsights>[0]) => buildInsights(m, now).map(i => i.title);

describe("buildInsights", () => {
  it("reports on schedule when progress tracks elapsed time", () => {
    expect(titles(base)).toEqual(["On schedule"]);
  });

  it("flags behind schedule, overpayment, overdue milestones and missing cameras", () => {
    expect(
      titles({
        ...base,
        progress: 10,
        amountPaid: 600,
        liveCameraCount: 0,
        milestones: [
          { title: "Plinth", date: "2026-08-01", status: "in-progress" },
          { title: "Slab", date: "2026-12-01", status: "pending" },
          { title: "Excavation", date: "2026-06-01", status: "completed" },
        ],
      }),
    ).toEqual(["Behind schedule", "1 milestone overdue", "Payments ahead of work", "No live cameras"]);
  });

  it("flags a project past its end date instead of a pace insight", () => {
    expect(titles({ ...base, daysLeft: -4 })).toEqual(["Past end date"]);
  });

  it("surfaces a due payment and stale site logs", () => {
    expect(
      buildInsights(
        { ...base, paymentDue: { label: "Plinth stage", amount: 250000, date: "Nov 2026" }, lastLogDate: "2026-10-01" },
        now,
      ).slice(1),
    ).toEqual([
      { tone: "warn", title: "Payment due", detail: "Plinth stage · ₹2,50,000 · Nov 2026" },
      { tone: "warn", title: "Site updates have gone quiet", detail: "The last site log was posted 12 days ago." },
    ]);
  });

  it("ignores milestone date labels without a year", () => {
    expect(titles({ ...base, milestones: [{ title: "Plinth", date: "15 Aug", status: "in-progress" }] })).toEqual(["On schedule"]);
  });

  it("stays quiet for a completed project and when data is missing", () => {
    expect(titles({ ...base, progress: 100, liveCameraCount: 0 })).toEqual([]);
    expect(titles({ ...base, progress: null, totalBudget: null, liveCameraCount: null })).toEqual([]);
  });
});

it("does not mark a milestone due today as overdue", () => {
  const today = new Date(2026, 9, 21, 14);
  const insights = buildInsights({ ...base, milestones: [{ title: "Plinth", date: "21 Oct 2026", status: "pending" }] }, today);
  expect(insights.some(i => i.title.includes("overdue"))).toBe(false);
});

it("does not infer an overdue day from a month-only target", () => {
  expect(titles({ ...base, milestones: [{ title: "Roof", date: "Oct 2026", status: "pending" }] })).not.toContain("1 milestone overdue");
});

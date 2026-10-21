import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import OverviewTab from "./OverviewTab";
import { toPaymentDue, useProjectModel, type ProjectModel } from "./data";

function model(payload: unknown): ProjectModel {
  let result: ProjectModel;
  function Model() { result = useProjectModel(payload); return null; }
  renderToStaticMarkup(<Model />);
  return result!;
}
const base = () => ({ m: model({ progress: 40, milestones: [] }), projectId: "project-selected", canViewPayments: true, paymentDue: null, paymentState: "ready" as const, logs: [], logsFailed: false, onOpenMilestones: vi.fn() });

describe("dashboard overview", () => {
  it("normalizes backend milestones without inventing completion", () => {
    expect(model({ milestones: [
      { title: "Foundation", date_label: "21 Oct 2026", status: "Done" },
      { title: "Slab", date_label: "22 Oct 2026", status: "Active" },
      { title: "Roof", status: "Upcoming" },
    ] }).milestones).toEqual([
      { title: "Foundation", date: "21 Oct 2026", status: "completed" },
      { title: "Slab", date: "22 Oct 2026", status: "in-progress" },
      { title: "Roof", date: "", status: "pending" },
    ]);
  });

  it("reads due amounts and dates from the payment response", () => {
    expect(toPaymentDue({ milestones: [{ status: "Due", label: "Slab", amountInr: 250000, dateLabel: "Nov 2026" }] })).toEqual({ label: "Slab", amount: 250000, date: "Nov 2026" });
    expect(toPaymentDue(null)).toBeNull();
  });

  it("distinguishes unavailable payment and site data from empty results", () => {
    const html = renderToStaticMarkup(<OverviewTab {...base()} paymentState="error" logsFailed />);
    expect(html).toContain("Payment schedule unavailable");
    expect(html).toContain("Site updates unavailable");
    expect(html).not.toContain("Nothing due right now");
    expect(html).not.toContain("No site update posted yet");
  });

  it("keeps payment data hidden without permission and preserves project links", () => {
    const html = renderToStaticMarkup(<OverviewTab {...base()} canViewPayments={false} />);
    expect(html).not.toContain("Paid so far");
    expect(html).toContain("/live-monitor?project=project-selected");
  });

  it("shows loading before claiming no payment is due", () => {
    const html = renderToStaticMarkup(<OverviewTab {...base()} paymentState="loading" />);
    expect(html).toContain("Loading payment schedule");
    expect(html).not.toContain("Nothing due right now");
  });
});

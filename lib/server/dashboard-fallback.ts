import { DEFAULT_PROJECT_ID } from "./project-context";

export function getDashboardFallback(projectId = DEFAULT_PROJECT_ID, customerName = "Ranjan Ojha") {
  return {
    project: {
      id: projectId,
      customerName,
      projectName: "Villa Ranchi",
      location: "Ranchi",
      progressPercent: 42,
      daysOnSite: 87,
      daysRemaining: 210,
      amountPaidInr: 4_200_000,
      totalBudgetInr: 12_000_000,
      lastUpdatedAt: "2026-06-26T18:02:00+05:30",
      alertText: "Ground floor beam casting is scheduled next.",
    },
    metrics: {
      overallProgress: "42%",
      daysOnSite: "87",
      amountPaid: "₹42L",
      totalBudget: "₹1.2Cr",
      catalogSkus: 6,
      activeCameras: 4,
      laborPresent: 14,
    },
    milestones: [
      { id: "ms-survey", title: "Site survey and soil testing", date: "Completed 14 Feb 2026", status: "Done" },
      { id: "ms-foundation", title: "Foundation and plinth", date: "Completed 18 Apr 2026", status: "Done" },
      { id: "ms-column", title: "Ground floor column casting", date: "Completed 23 Jun 2026", status: "Done" },
      { id: "ms-slab", title: "Ground floor beam and slab", date: "Estimated 15 Jul 2026", status: "Active" },
      { id: "ms-brick", title: "Brick masonry", date: "Estimated Aug 2026", status: "Upcoming" },
    ],
    team: [
      { id: "team-ak", initials: "AK", name: "Amit Kumar", role: "Project Manager", phone: "+91 98765 43210" },
      { id: "team-sr", initials: "SR", name: "Suresh Rao", role: "Site Engineer", phone: "+91 98765 43211" },
      { id: "team-pm", initials: "PM", name: "Priya Mehta", role: "Lead Architect", phone: "+91 98765 43212" },
    ],
    todayReport: [
      { label: "Workers on site today", value: "14 workers" },
      { label: "Work done today", value: "Shuttering GF columns" },
      { label: "Weather", value: "Sunny - no delay" },
      { label: "Quality check", value: "All passed" },
    ],
  };
}

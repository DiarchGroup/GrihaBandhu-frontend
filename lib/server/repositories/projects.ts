import { prisma } from "@/lib/server/prisma";

import { formatInrShort } from "./shared";

type ProjectMilestone = {
  id: string;
  title: string;
  date: string;
  status: "Done" | "Active" | "Upcoming";
};

export function getProject(projectId: string) {
  return prisma.projects.findUniqueOrThrow({ where: { id: projectId } });
}

export async function getProjectSummary(projectId: string) {
  const project = await getProject(projectId);
  const [milestoneRows, team, activeCameras, catalogSkus] = await Promise.all([
    prisma.milestones.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" },
      select: { id: true, title: true, date_label: true, status: true },
    }),
    prisma.project_team.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" },
      select: { id: true, initials: true, name: true, role: true, phone: true },
    }),
    prisma.site_cameras.count({ where: { project_id: projectId, status: "live" } }),
    prisma.materials.count(),
  ]);
  const laborPresent = 14;

  const milestones: ProjectMilestone[] = milestoneRows.map((row) => ({
    id: row.id,
    title: row.title,
    date: row.date_label,
    status: row.status as ProjectMilestone["status"],
  }));

  return {
    project: {
      id: project.id,
      customerName: project.customer_name,
      projectName: project.project_name,
      location: project.location,
      progressPercent: project.progress_percent,
      daysOnSite: project.days_on_site,
      daysRemaining: project.days_remaining,
      amountPaidInr: project.amount_paid_inr,
      totalBudgetInr: project.total_budget_inr,
      lastUpdatedAt: project.last_updated_at,
      alertText: project.alert_text,
    },
    metrics: {
      overallProgress: `${project.progress_percent}%`,
      daysOnSite: project.days_on_site.toString(),
      amountPaid: formatInrShort(project.amount_paid_inr),
      totalBudget: formatInrShort(project.total_budget_inr),
      catalogSkus,
      activeCameras,
      laborPresent,
    },
    milestones,
    team,
    todayReport: [
      { label: "Workers on site today", value: `${laborPresent} workers` },
      { label: "Work done today", value: "Shuttering GF columns" },
      { label: "Weather", value: "Sunny - no delay" },
      { label: "Quality check", value: "All passed" },
    ],
  };
}


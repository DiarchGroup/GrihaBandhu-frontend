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

export async function cloneDemoProject(newProjectId: string, newCustomerName: string) {
  // Find the source demo project
  const sourceProject = await prisma.projects.findUnique({
    where: { id: "GRB-2026-0412" }
  });
  if (!sourceProject) return;

  // Insert the new project
  await prisma.projects.create({
    data: {
      id: newProjectId,
      customer_name: newCustomerName,
      project_name: `Villa ${newCustomerName.split(" ")[0]}`,
      location: sourceProject.location,
      progress_percent: sourceProject.progress_percent,
      days_on_site: sourceProject.days_on_site,
      days_remaining: sourceProject.days_remaining,
      amount_paid_inr: sourceProject.amount_paid_inr,
      total_budget_inr: sourceProject.total_budget_inr,
      last_updated_at: sourceProject.last_updated_at,
      alert_text: sourceProject.alert_text,
    }
  });

  // Query and copy related tables
  const [
    team,
    milestones,
    boqLines,
    cameras,
    activityLogs,
    designs,
    payments
  ] = await Promise.all([
    prisma.project_team.findMany({ where: { project_id: "GRB-2026-0412" } }),
    prisma.milestones.findMany({ where: { project_id: "GRB-2026-0412" } }),
    prisma.boq_lines.findMany({ where: { project_id: "GRB-2026-0412" } }),
    prisma.site_cameras.findMany({ where: { project_id: "GRB-2026-0412" } }),
    prisma.site_activity_logs.findMany({ where: { project_id: "GRB-2026-0412" } }),
    prisma.design_documents.findMany({ where: { project_id: "GRB-2026-0412" } }),
    prisma.payment_milestones.findMany({ where: { project_id: "GRB-2026-0412" } })
  ]);

  const { randomUUID } = await import("node:crypto");

  await Promise.all([
    // Insert team
    ...team.map(t => prisma.project_team.create({
      data: {
        id: `team-${randomUUID()}`,
        project_id: newProjectId,
        initials: t.initials,
        name: t.name,
        role: t.role,
        phone: t.phone,
        sort_order: t.sort_order
      }
    })),
    // Insert milestones
    ...milestones.map(m => prisma.milestones.create({
      data: {
        id: `ms-${randomUUID()}`,
        project_id: newProjectId,
        title: m.title,
        date_label: m.date_label,
        status: m.status,
        sort_order: m.sort_order
      }
    })),
    // Insert boq lines
    ...boqLines.map(b => prisma.boq_lines.create({
      data: {
        id: `boq-${randomUUID()}`,
        project_id: newProjectId,
        material_id: b.material_id,
        label: b.label,
        category: b.category,
        quantity: b.quantity,
        unit_rate_inr: b.unit_rate_inr,
        unit: b.unit,
        sort_order: b.sort_order
      }
    })),
    // Insert cameras
    ...cameras.map(c => prisma.site_cameras.create({
      data: {
        id: `cam-${randomUUID()}`,
        project_id: newProjectId,
        name: c.name,
        location: c.location,
        status: c.status,
        active_viewers: c.active_viewers,
        stream_url: c.stream_url,
        archive_url: c.archive_url,
        sort_order: c.sort_order
      }
    })),
    // Insert activity logs
    ...activityLogs.map(a => prisma.site_activity_logs.create({
      data: {
        id: `log-${randomUUID()}`,
        project_id: newProjectId,
        time_label: a.time_label,
        description: a.description,
        badge: a.badge,
        color_key: a.color_key,
        sort_order: a.sort_order
      }
    })),
    // Insert design documents
    ...designs.map(d => prisma.design_documents.create({
      data: {
        id: `design-${randomUUID()}`,
        project_id: newProjectId,
        title: d.title,
        status: d.status,
        description: d.description,
        file_type: d.file_type,
        version: d.version,
        file_url: d.file_url,
        sort_order: d.sort_order
      }
    })),
    // Insert payment milestones
    ...payments.map(p => prisma.payment_milestones.create({
      data: {
        id: `pay-${randomUUID()}`,
        project_id: newProjectId,
        label: p.label,
        date_label: p.date_label,
        amount_inr: p.amount_inr,
        status: p.status,
        certification_note: p.certification_note,
        sort_order: p.sort_order
      }
    }))
  ]);
}


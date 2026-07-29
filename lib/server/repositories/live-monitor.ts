import { prisma } from "@/lib/server/prisma";

import { getProject } from "./projects";

export async function getLiveMonitor(projectId: string) {
  const [cameraRows, logRows, project] = await Promise.all([
    prisma.site_cameras.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" },
      select: { id: true, name: true, location: true, status: true, active_viewers: true, stream_url: true, archive_url: true },
    }),
    prisma.site_activity_logs.findMany({
      where: { project_id: projectId },
      orderBy: { sort_order: "asc" },
      select: { id: true, time_label: true, description: true, badge: true, color_key: true },
    }),
    getProject(projectId),
  ]);

  const cameras = cameraRows.map((camera) => ({
    id: camera.id,
    name: camera.name,
    location: camera.location,
    status: camera.status,
    activeViewers: camera.active_viewers,
    streamUrl: camera.stream_url,
    archiveUrl: camera.archive_url,
  }));
  const logs = logRows.map((log) => ({
    id: log.id,
    time: log.time_label,
    description: log.description,
    badge: log.badge,
    colorKey: log.color_key,
  }));
  const activeCameras = cameras.filter((camera) => camera.status === "live").length;

  return {
    cameras,
    logs,
    stats: {
      activeCameras,
      workersToday: 14,
      workDaysDone: project.days_on_site,
      photosToday: 12,
      delaysThisMonth: 0,
      photoArchiveCount: 1044,
      droneVideos: 3,
    },
    downloads: {
      todayPhotosUrl: "/downloads/grb-2026-0412/today-photos.zip",
      activityReportUrl: "/downloads/grb-2026-0412/activity-report.pdf",
    },
  };
}

"use client";

import { useMemo } from "react";
import { MapPin, Pencil } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden, type Forbidden } from "@/lib/client/project-data";

import { inr, useProjectModel } from "./detail/data";
import { StatusBadge, HeroStat, HeroProgressCard } from "./detail/shared";
import OverviewTab from "./detail/OverviewTab";
import MembersTab from "./detail/MembersTab";
import TeamTab from "./detail/TeamTab";
import MilestonesTab from "./detail/MilestonesTab";

type DashboardPayload = Record<string, unknown>;

export default function OwnerDashboard({
  projectId,
  project,
}: {
  projectId: string;
  project: Record<string, unknown>;
}) {
  const { can } = useProjectAccess();
  const canViewPayments = can(PERMISSIONS.paymentView);

  // Richer dashboard telemetry, only when dashboard:view is held. A 403 resolves
  // to FORBIDDEN and we simply fall back to the project detail we already have.
  const { data: dashboard } = useQuery<DashboardPayload | Forbidden>({
    queryKey: ["project-dashboard", projectId],
    queryFn: () => fetchProjectResource<DashboardPayload>(projectId, "dashboard"),
    enabled: can(PERMISSIONS.dashboardView),
    retry: false,
  });

  // Siblings sit beside `project` in the envelope, not inside it — read them
  // explicitly so spreading `root` can't shadow them.
  const merged = useMemo(() => {
    if (!dashboard || isForbidden(dashboard)) return project;
    const d: any = dashboard;
    const root: any = d.project ?? d;
    const prev: any = project;
    return {
      ...prev,
      ...root,
      milestones: d.milestones ?? prev.milestones,
      team: d.team ?? prev.team,
      liveCameraCount: d.liveCameraCount ?? prev.liveCameraCount,
      materialsCatalogCount: d.materialsCatalogCount ?? prev.materialsCatalogCount,
    };
  }, [project, dashboard]);

  const m = useProjectModel(merged);

  return (
    <div className="flex flex-1 flex-col gap-6 pb-8 animate-fadeIn max-w-[1200px] mx-auto w-full">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <span className="font-medium text-[var(--lux-deep)] truncate">{m.name}</span>
      </nav>

      <div className="rounded-[20px] border border-[var(--lux-line)] bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--lux-deep)] leading-tight truncate">{m.name}</h1>
            {m.location && (
              <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--lux-moss)] opacity-80">
                <span className="inline-flex items-center gap-2"><MapPin className="size-4" strokeWidth={1.5} /> {m.location}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <EditProjectAction projectId={projectId} />
            <StatusBadge status={m.status} />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <HeroProgressCard percent={m.progress} />
          <HeroStat label="Days on Site" value={m.daysOnSite === null ? null : String(m.daysOnSite)} unit="days" />
          <HeroStat label="Days Left" value={m.daysLeft === null ? null : String(m.daysLeft)} unit="days" accent />
          {/* Budget figures are money: only for callers who can see payments. */}
          {canViewPayments && (
            <>
              <HeroStat label="Amount Paid" value={m.amountPaid === null ? null : inr(m.amountPaid)} />
              <HeroStat label="Total Budget" value={m.totalBudget === null ? null : inr(m.totalBudget)} />
            </>
          )}
        </div>
      </div>

      {m.alert && (
        <p className="rounded-[16px] border border-[var(--lux-line)] bg-[var(--lux-paper)] px-5 py-4 text-[13px] text-[var(--lux-deep)]">
          {m.alert}
        </p>
      )}

      <OverviewTab m={m} canViewPayments={canViewPayments} />
      <MembersTab projectId={projectId} />
      <TeamTab team={m.team} />
      <MilestonesTab milestones={m.milestones} />
    </div>
  );
}

// Only rendered with project:edit — the permission, not a role name.
function EditProjectAction({ projectId }: { projectId: string }) {
  const { can } = useProjectAccess();
  if (!can(PERMISSIONS.projectEdit)) return null;

  return (
    <a
      href={`/admin-projects/${encodeURIComponent(projectId)}`}
      className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--lux-line)] bg-white px-3.5 text-[12.5px] font-medium text-[var(--lux-deep)] transition-colors hover:bg-[var(--lux-paper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
    >
      <Pencil className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
      Edit Project
    </a>
  );
}

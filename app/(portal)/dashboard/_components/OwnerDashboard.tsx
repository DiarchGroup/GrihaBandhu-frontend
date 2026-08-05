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
    <div className="flex w-full flex-1 flex-col gap-6 pb-8 animate-fadeIn">
      <div className="rounded-[18px] border border-[var(--lux-line)] bg-white p-6 sm:p-9 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <h1
            className="min-w-0 truncate text-[clamp(30px,4vw,50px)] leading-[1.02] tracking-[-0.04em] text-[var(--lux-deep)]"
            style={{ fontFamily: "Canela, Georgia, serif", fontWeight: 400 }}
          >
            {m.name}
          </h1>

          {/* Location sits with the status controls, right-aligned against them. */}
          <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
            <div className="flex items-center gap-3">
              <EditProjectAction projectId={projectId} />
              <StatusBadge status={m.status} />
            </div>
            {m.location && (
              <span className="inline-flex items-center gap-2 text-[12px] text-[var(--lux-moss)] opacity-75">
                <MapPin className="size-3.5 shrink-0" strokeWidth={1.5} /> {m.location}
              </span>
            )}
          </div>
        </div>

        {/* Every tile is one equal track. auto-fit keeps the row flush whether or
            not the two money cards are gated out. */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:[grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
          <HeroProgressCard percent={m.progress} />
          <HeroStat label="Days on Site" value={m.daysOnSite === null ? null : String(m.daysOnSite)} unit="Days" />
          <HeroStat label="Days Left" value={m.daysLeft === null ? null : String(m.daysLeft)} unit="Days" accent />
          {/* Budget figures are money: only for callers who can see payments. */}
          {canViewPayments && (
            <>
              <HeroStat label="Amount Paid" value={m.amountPaid === null ? null : inr(m.amountPaid)} />
              <HeroStat label="Total Budget" value={m.totalBudget === null ? null : inr(m.totalBudget)} />
            </>
          )}
        </div>
      </div>

      {/* Editorial pull-quote, echoing .royal-manifesto-copy on the landing page:
          Canela light italic, tight tracking, gold rule instead of a full border. */}
      {m.alert && (
        <figure className="border-l-2 border-[#C9A24D] pl-6 sm:pl-8">
          <span className="mb-2.5 block text-[9px] font-extrabold uppercase leading-none tracking-[0.12em] text-[#C9A24D]">
            Latest from site
          </span>
          <blockquote
            className="text-[clamp(17px,1.9vw,26px)] leading-[1.14] tracking-[-0.035em] text-[var(--lux-deep)]"
            style={{ fontFamily: "Canela, Georgia, serif", fontStyle: "italic", fontWeight: 300 }}
          >
            {m.alert}
          </blockquote>
        </figure>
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

"use client";

import { useMemo, useState } from "react";
import {
  MapPin,
  Pencil,
  Home,
  Map,
  Contact,
  Users,
  Sparkles,
  User,
  Activity,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden, type Forbidden } from "@/lib/client/project-data";

import { inr, toPaymentDue, useProjectModel } from "./detail/data";
import { StatusBadge, HeroStat, HeroProgressCard } from "./detail/shared";
import OverviewTab from "./detail/OverviewTab";
import MembersTab from "./detail/MembersTab";
import MilestonesTab from "./detail/MilestonesTab";
import TeamTab from "./detail/TeamTab";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { inrInWords } from "@/lib/format-inr-words";
import { buildInsights, type InsightTone } from "@/lib/project-insights";
import { fetchSiteLogs } from "@/lib/site-logs";

const TONE_DOT: Record<InsightTone, string> = {
  risk: "bg-[#EF4444]",
  warn: "bg-[#F59E0B]",
  good: "bg-[#22C55E]",
  info: "bg-white/40",
};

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
  const [tab, setTab] = useState("overview");

  const TABS = [
    { key: "overview", label: "Overview", icon: Home },
    { key: "milestones", label: "Milestones", icon: Map },
    { key: "team", label: "Team", icon: Users },
    { key: "members", label: "Members", icon: Contact },
  ];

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
      ...root,
      ...prev,
      progress: prev.progress_percent ?? prev.progress ?? prev.progressPercent ?? 0,
      progressPercent: prev.progress_percent ?? prev.progress ?? prev.progressPercent ?? 0,
      progress_percent: prev.progress_percent ?? prev.progress ?? prev.progressPercent ?? 0,
      milestones: d.milestones ?? prev.milestones,
      team: d.team ?? prev.team,
      liveCameraCount: d.liveCameraCount ?? prev.liveCameraCount,
      materialsCatalogCount: d.materialsCatalogCount ?? prev.materialsCatalogCount,
    };
  }, [project, dashboard]);

  const m = useProjectModel(merged);

  // Same key as the live-monitor feed, so the two share one cached read.
  const { data: logs, isError: logsFailed } = useQuery({
    queryKey: ["site-logs", projectId],
    queryFn: () => fetchSiteLogs(projectId),
    retry: false,
  });
  const { data: payments, isError: paymentsFailed } = useQuery({
    queryKey: ["project-payments", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "payments"),
    enabled: canViewPayments,
    retry: false,
  });
  const paymentDue = useMemo(
    () => (!payments || paymentsFailed || isForbidden(payments) ? null : toPaymentDue(payments)),
    [payments, paymentsFailed],
  );

  // Payment figures stay out of the insights unless payment:view is held.
  const insights = useMemo(
    () =>
      buildInsights({
        ...m,
        ...(canViewPayments ? {} : { totalBudget: null, amountPaid: null }),
        paymentDue: canViewPayments ? paymentDue : null,
        lastLogDate: logsFailed ? null : logs?.[0]?.logDate ?? null,
      }),
    [m, canViewPayments, paymentDue, logs, logsFailed],
  );

  // Negative margins cancel the portal layout's gutter (px-4 sm:px-8 pt-6
  // pb-12) so the dark surface runs edge to edge under the navbar.
  return (
    <div className="-mx-4 -mt-6 -mb-12 min-h-screen sm:-mx-8 bg-black p-3 sm:p-5 font-sans text-white selection:bg-[#C9A24D] selection:text-black relative z-0">
      {/* One constrained column so the hero, tabs and content share an edge. */}
      <div className="max-w-[1400px] mx-auto w-full space-y-5 sm:space-y-8">
        {/* Hero container: gold border with a soft glow spread evenly on all four
          sides. Wraps the title + KPI row only - the tabs and tab content sit on
          the plain black page below it. */}
        <div className="relative overflow-hidden rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          {/* House illustration placed above the Total Budget KPI */}
          <div className="pointer-events-none select-none absolute top-4 sm:top-4.5 md:top-5 lg:top-6 right-3 sm:right-6 md:right-8 w-[160px] sm:w-[200px] md:w-[250px] lg:w-[280px] h-[80px] sm:h-[100px] md:h-[125px] lg:h-[140px] overflow-hidden z-0 hidden min-[540px]:flex items-center justify-end">
            <img
              src="/customer/house-illustration.webp"
              alt="House Architecture"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="relative z-10">
            <PageHeader
              dark
              className="pb-0 mb-0 border-b-0"
              title={
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[#C9923B] capitalize">{m.name}</span>
                  <EditProjectAction projectId={projectId} />
                </div>
              }
              metadata={
                <>
                  <PageHeaderMeta dark label="Client" value={m.customer} icon={User} labelIcon />
                  <PageHeaderMeta dark label="Current Stage" value={<StatusBadge status={m.status} />} icon={Activity} labelIcon />
                  <PageHeaderMeta dark label="Location" value={m.location} icon={MapPin} labelIcon />
                </>
              }
              kpis={
                <>
                  <HeroProgressCard percent={m.progress ?? 0} />
                  <HeroStat
                    label="Days Left"
                    value={m.daysLeft === null ? "-" : String(m.daysLeft)}
                    image="/customer/project-timeline.webp"
                    imageClassName="scale-[1.18]"
                  />
                  {canViewPayments ? (
                    <>
                      <HeroStat
                        label="Amount Paid"
                        value={inr(m.amountPaid ?? 0)}
                        note={inrInWords(m.amountPaid ?? 0)}
                        compact
                        image="/customer/material-rate.webp"
                      />
                      <HeroStat
                        label="Total Budget"
                        value={inr(m.totalBudget ?? 0)}
                        note={inrInWords(m.totalBudget ?? 0)}
                        compact
                        image="/customer/payment-wallet-alert.webp"
                      />
                    </>
                  ) : (
                    <>
                      <HeroStat
                        label="Days on Site"
                        value={m.daysOnSite === null ? "-" : String(m.daysOnSite)}
                        image="/customer/dash-projects-created.webp"
                      />
                    </>
                  )}
                </>
              }
            />
          </div>
        </div>

        {/* Navigation Tabs. The capsule sizes to its labels, so it needs a
          full-width row to align with the content grid below. */}
        <div className="w-full">
          <Tabs
            dark
            tabs={TABS.map(t => ({ id: t.key, label: t.label, icon: t.icon }))}
            activeTab={tab}
            onChange={setTab}
          />
        </div>

        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-8">
          <div className="lg:col-span-2 space-y-5 sm:space-y-8">
            {tab === "overview" && (
              <OverviewTab
                m={m}
                projectId={projectId}
                canViewPayments={canViewPayments && !isForbidden(payments)}
                paymentState={paymentsFailed ? "error" : payments === undefined ? "loading" : "ready"}
                paymentDue={paymentDue}
                logs={logs}
                logsFailed={logsFailed}
                onOpenMilestones={() => setTab("milestones")}
              />
            )}
            {tab === "team" && <TeamTab team={m.team} />}
            {tab === "members" && <MembersTab projectId={projectId} />}
            {tab === "milestones" && <MilestonesTab milestones={m.milestones} />}
          </div>

          {/* Analytics Sidebar */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-5 overflow-hidden rounded-3xl border border-[#C9923B]/80 bg-[#121214] shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] flex flex-col p-5">
              <div className="flex items-center gap-3 mb-6">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D]">
                  <Sparkles className="size-4" strokeWidth={1.75} />
                </span>
                <h3 className="font-[Canela,serif] text-[15px] font-bold text-white!">Project Insights</h3>
              </div>

              {insights.length > 0 ? (
                <ul className="flex-1 space-y-3">
                  {insights.map(i => (
                    <li key={i.title} className="flex gap-3 rounded-2xl border border-white/[0.08] bg-[#17161A]/50 p-3.5">
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${TONE_DOT[i.tone]}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-white">{i.title}</p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-white/55">{i.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 py-12 rounded-2xl border border-dashed border-[#C9923B]/25 bg-[#17161A]/50">
                  <div className="relative mb-3.5 flex items-center justify-center">
                    <div className="relative w-[68px] sm:w-[76px] h-[40px] sm:h-[46px]">
                      <img
                        src="/customer/ai-insights-house.webp"
                        alt="House Illustration"
                        className="w-full h-full object-contain pointer-events-none select-none"
                      />
                    </div>
                  </div>
                  <h4 className="font-[Canela,serif] text-[16px] font-bold text-white mb-1.5">
                    Nothing to show
                  </h4>
                  <p className="text-[12.5px] text-white/50 leading-relaxed max-w-[240px]">
                    Insights appear as schedule and site activity become available.
                  </p>
                </div>
              )}

              <button
                disabled
                className="w-full h-11 mt-6 rounded-full border border-white/10 bg-white/[0.02] text-white/30 text-[13.5px] font-medium cursor-not-allowed transition-all"
              >
                Generate full report
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Only rendered with project:edit — the permission, not a role name.
// Kept outside the h1 so header/serif styles never cascade onto the control.
function EditProjectAction({ projectId }: { projectId: string }) {
  const { can } = useProjectAccess();
  if (!can(PERMISSIONS.projectEdit)) return null;

  return (
    <a
      href={`/orgadmin-projects/${encodeURIComponent(projectId)}`}
      // Inline color: portal styles override text-* on anchors in some routes.
      style={{ color: "#FFFFFF", fontFamily: "inherit" }}
      className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-4 font-sans text-[12.5px] font-bold tracking-normal no-underline shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/40"
    >
      <Pencil className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      <span className="whitespace-nowrap">Edit Project</span>
    </a>
  );
}

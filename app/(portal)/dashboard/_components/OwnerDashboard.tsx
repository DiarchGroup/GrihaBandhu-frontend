"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  MapPin,
  Pencil,
  Home,
  Map,
  Users,
  Contact,
  CheckCircle2,
  Activity,
  Sparkles,
  CalendarCheck,
  Wallet,
  Landmark,
  type LucideIcon,
} from "lucide-react";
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
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";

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

  return (
    <div className="min-h-screen bg-[#FCFAF6] p-4 md:p-8 space-y-8 font-sans text-[#0D0B0E] selection:bg-[#2B0A45] selection:text-[#D4A34A] rounded-[24px] border border-[#ECE6DD] relative overflow-hidden z-0 shadow-sm">
      
      <PageHeader
        title={
          <div className="flex items-center gap-4 flex-wrap">
            <span>{m.name}</span>
            {m.alert && (
              <p className="rounded-full border border-[#F5E6C4] bg-[#FDF9F0] px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#8C6D23] shadow-sm inline-flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-[#D4A34A] shrink-0" aria-hidden />
                <span className="whitespace-nowrap">{m.alert}</span>
              </p>
            )}
            <EditProjectAction projectId={projectId} />
          </div>
        }
        metadata={
          <>
            <PageHeaderMeta label="Client" value={m.customer} />
            <PageHeaderMeta label="Current Stage" value={<StatusBadge status={m.status} />} />
            <PageHeaderMeta label="Location" value={m.location} icon={MapPin} />
          </>
        }
        kpis={
          <>
            <HeroProgressCard percent={m.progress} />
            <HeroStat label="Days Left" value={m.daysLeft === null ? null : String(m.daysLeft)} unit="days" accent />
            {canViewPayments ? (
              <>
                <HeroStat label="Amount Paid" value={m.amountPaid === null ? null : inr(m.amountPaid)} compact />
                <HeroStat label="Total Budget" value={m.totalBudget === null ? null : inr(m.totalBudget)} compact />
              </>
            ) : (
              <>
                <HeroStat label="Days on Site" value={m.daysOnSite === null ? null : String(m.daysOnSite)} unit="days" />
              </>
            )}
          </>
        }
      />

      {/* Navigation Tabs */}
      <Tabs
        tabs={TABS.map(t => ({ id: t.key, label: t.label, icon: t.icon }))}
        activeTab={tab}
        onChange={setTab}
        className="max-w-[1400px] mx-auto w-full mb-8"
      />

      <div className="max-w-[1400px] mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {tab === "overview" && <OverviewTab m={m} />}
          {tab === "members" && <MembersTab projectId={projectId} />}
          {tab === "team" && <TeamTab team={m.team} />}
          {tab === "milestones" && <MilestonesTab milestones={m.milestones} />}
        </div>

        {/* Analytics Sidebar */}
        <div className="lg:col-span-1 flex flex-col">
          <div className="flex-1 bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm flex flex-col">
            <div className="flex items-center gap-2 mb-6">
              <div className="size-8 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center">
                  <span className="text-[#D4A34A] font-bold text-lg leading-none">✦</span>
                </div>
                <h3 className="font-header text-[22px] tracking-tight">AI Project Insights</h3>
              </div>
              
              <div className="space-y-5 flex-1">
                <div className="p-4 bg-[#FAF5FF] border border-[#E9D5FF] rounded-[20px] transition-all hover:shadow-md">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#2B0A45] mb-1">Timeline Risk</p>
                  <p className="text-[13px] text-[#2B0A45] font-medium leading-relaxed">Project recently created. No timeline risks detected yet.</p>
                </div>
                <div className="p-4 bg-[#FDF9F0] border border-[#F5E6C4] rounded-[20px] transition-all hover:shadow-md">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#8C6D23] mb-1">Material Delays</p>
                  <p className="text-[13px] text-[#8C6D23] font-medium leading-relaxed">No material orders placed. Supply chain is currently inactive.</p>
                </div>
                <div className="p-4 bg-white border border-[#ECE6DD] rounded-[20px] transition-all hover:shadow-md">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#2B0A45] mb-1">Labour Efficiency</p>
                  <p className="text-[13px] text-[#2B0A45] font-medium leading-relaxed">Labour tracking will begin once site work commences. Quality score is 0%.</p>
                </div>
              </div>

              <button className="w-full h-11 mt-8 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] text-[#0D0B0E] text-[12px] font-bold hover:bg-[#2B0A45] hover:text-white transition-all shadow-sm">
                Generate Full Report
              </button>
            </div>
        </div>
      </div>
    </div>
  );
}

// Same structure as Payments trust ribbon (icons + 4× duplicate marquee).
const trustFeatures: { icon: LucideIcon; label: string }[] = [
  { icon: CheckCircle2, label: "Site Verified" },
  { icon: Activity, label: "Daily Sync Completed" },
  { icon: Sparkles, label: "AI Monitoring Active" },
  { icon: CalendarCheck, label: "Project On Schedule" },
  { icon: Wallet, label: "Budget Healthy" },
  { icon: Landmark, label: "Escrow Linked" },
];

// Only rendered with project:edit — the permission, not a role name.
// Kept outside the h1 so header/serif styles never cascade onto the control.
function EditProjectAction({ projectId }: { projectId: string }) {
  const { can } = useProjectAccess();
  if (!can(PERMISSIONS.projectEdit)) return null;

  return (
    <a
      href={`/admin-projects/${encodeURIComponent(projectId)}`}
      // Inline color: portal styles override text-* on anchors in some routes.
      style={{ color: "#2B0A45", fontFamily: "inherit" }}
      className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[#ECE6DD] bg-white px-3.5 font-sans text-[12px] font-medium tracking-normal no-underline shadow-sm transition-colors hover:bg-[#FCFAF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
    >
      <Pencil className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      <span className="whitespace-nowrap">Edit Project</span>
    </a>
  );
}

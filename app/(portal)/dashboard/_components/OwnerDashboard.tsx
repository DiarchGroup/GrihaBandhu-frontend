"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { MapPin, Pencil, Home, Map, Users, Contact } from "lucide-react";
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
    <div className="min-h-screen bg-[#FCFAF6] p-4 md:p-8 space-y-10 font-sans text-[#0D0B0E] selection:bg-[#2B0A45] selection:text-[#D4A34A] rounded-[32px] border border-[#ECE6DD] relative overflow-hidden z-0 shadow-[inset_0_2px_20px_rgba(0,0,0,0.02)]">
      
      {/* Premium Hero Background Layer */}
      <div 
        className="absolute top-0 left-0 right-0 h-[450px] md:h-[520px] pointer-events-none -z-10 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent 100%)"
        }}
      >
        <Image
          src="/dashboard_construction.png"
          alt="Luxury Construction Site"
          fill
          priority
          unoptimized={true}
          className="object-cover object-[center_30%]"
          sizes="100vw"
        />
        {/* Soft Ivory to Transparent Gradient + Blur */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#FCFAF6]/90 via-[#FCFAF6]/60 to-transparent backdrop-blur-[8px]" />
        {/* Subtle Vignette */}
        <div className="absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.1)]" />
      </div>

      {/* ── 1. HERO SECTION ─────────────────────────── */}
      <div className="flex flex-col lg:flex-row gap-8 justify-between items-start pt-4 relative z-10">
        {/* Left: Metadata */}
        <div className="space-y-4 max-w-xl min-w-0 w-full">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-[10px] font-bold tracking-[0.2em] text-[#8F8A94] uppercase">Project Overview</span>
            </div>
            <h1 className="font-header text-[48px] md:text-[64px] tracking-[-0.04em] leading-[0.9] text-[#0D0B0E] flex flex-wrap items-center gap-4 min-w-0">
              <span className="min-w-0 break-words">{m.name}</span>
              <EditProjectAction projectId={projectId} />
            </h1>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1 truncate">Project ID</p>
              <p className="font-medium text-[14px] break-all">{projectId}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1 truncate">Client</p>
              <p className="font-medium text-[14px] break-words">{m.customer}</p>
            </div>
            <div className="min-w-0 overflow-hidden">
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1 truncate">Current Stage</p>
              <div className="min-w-0 max-w-full">
                <StatusBadge status={m.status} />
              </div>
            </div>
            <div className="min-w-0 overflow-hidden">
              <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1 truncate">Location</p>
              <p className="font-medium text-[14px] flex items-start gap-1.5 min-w-0">
                <MapPin className="size-3.5 text-[#8F8A94] shrink-0 mt-0.5" />
                <span className="min-w-0 break-words">{m.location}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Right: Floating KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-2 gap-3 w-full lg:w-auto">
          <HeroProgressCard percent={m.progress} />
          <HeroStat label="Days Left" value={m.daysLeft === null ? null : String(m.daysLeft)} unit="days" accent />
          {canViewPayments ? (
            <>
              <HeroStat label="Amount Paid" value={m.amountPaid === null ? null : inr(m.amountPaid)} />
              <HeroStat label="Total Budget" value={m.totalBudget === null ? null : inr(m.totalBudget)} />
            </>
          ) : (
             <>
               <HeroStat label="Days on Site" value={m.daysOnSite === null ? null : String(m.daysOnSite)} unit="days" />
               <div />
             </>
          )}
        </div>
      </div>
      {/* Enterprise Trust Ribbon */}
      <div 
        className="relative overflow-hidden py-4 border-y border-[#ECE6DD] bg-white/50 backdrop-blur-sm rounded-[24px]"
        style={{ maskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)", WebkitMaskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)" }}
      >
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes marquee {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee {
            animation: marquee 25s linear infinite;
          }
          .animate-marquee:hover {
            animation-play-state: paused;
          }
        `}} />
        <div className="flex whitespace-nowrap animate-marquee w-max">
          {[1, 2, 3, 4].map((_, i) => (
            <div key={i} className="flex shrink-0">
              <div className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <span className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors">✔</span>
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">AI Monitoring Active</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <span className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors">✔</span>
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">Project On Schedule</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <span className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors">✔</span>
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">Budget Healthy</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <span className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors">✔</span>
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">Escrow Linked</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <span className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors">✔</span>
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">Site Verified</span>
              </div>
              <div className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <span className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors">✔</span>
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">Daily Sync Completed</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {m.alert && (
        <div className="w-full min-w-0">
          <p className="rounded-xl border border-[#F5E6C4] bg-[#FDF9F0] px-4 py-2.5 text-[12px] font-medium leading-relaxed tracking-wide text-[#8C6D23] shadow-sm flex items-start gap-2 max-w-full">
            <span className="size-1.5 rounded-full bg-[#D4A34A] shrink-0 mt-1.5" />
            <span className="min-w-0 break-words whitespace-normal">{m.alert}</span>
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="max-w-[1400px] mx-auto w-full border-b border-[#ECE6DD]">
        <nav className="flex items-center gap-8 overflow-x-auto scrollbar-none px-2" aria-label="Tabs">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 py-4 border-b-2 transition-all select-none cursor-pointer whitespace-nowrap ${
                  active
                    ? "border-[#2B0A45] text-[#0D0B0E]"
                    : "border-transparent text-[#8F8A94] hover:text-[#0D0B0E] hover:border-[#ECE6DD]"
                }`}
              >
                <Icon className={`size-4 ${active ? "text-[#2B0A45]" : "text-[#A8A3AD]"}`} strokeWidth={active ? 2 : 1.75} />
                <span className={`text-[13px] ${active ? "font-bold" : "font-medium"}`}>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="max-w-[1400px] mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {tab === "overview" && <OverviewTab m={m} canViewPayments={canViewPayments} />}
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

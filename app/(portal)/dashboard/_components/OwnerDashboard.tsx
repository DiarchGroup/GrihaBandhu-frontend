"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, MapPin, ChevronRight, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Role } from "@/lib/roles";
import NoProjectAvailable from "@/components/dashboard/NoProjectAvailable";

import { inr, useProjectModel, TABS, DOCUMENTS, PHOTOS, UPDATES, ACTIVITY } from "./detail/data";
import { StatusBadge, HeroStat, HeroProgressCard } from "./detail/shared";
import OverviewTab from "./detail/OverviewTab";
import MilestonesTab from "./detail/MilestonesTab";
import PaymentsTab from "./detail/PaymentsTab";
import DocumentsTab from "./detail/DocumentsTab";
import PhotosTab from "./detail/PhotosTab";
import UpdatesTab from "./detail/UpdatesTab";
import ActivityLogTab from "./detail/ActivityLogTab";

type ProjectSummary = {
  project: {
    id: string;
    customerName: string;
    projectName: string;
    location: string;
    progressPercent: number;
    daysOnSite: number;
    daysRemaining: number;
    amountPaidInr: number;
    totalBudgetInr: number;
    lastUpdatedAt: string;
    alertText: string;
  };
  milestones: Array<{ title: string; date: string; status: string }>;
  team: Array<{ id: string; initials: string; name: string; role: string; phone: string }>;
  metrics: {
    overallProgress: string;
    daysOnSite: string;
    amountPaid: string;
    totalBudget: string;
    catalogSkus: number;
  };
};

async function fetchSummary(): Promise<ProjectSummary> {
  const response = await fetch("/api/dashboard-summary");
  if (!response.ok) throw new Error("Failed to fetch project summary data");
  return response.json();
}

export default function OwnerDashboard({ role = "" }: { role?: Role } = {}) {
  void role; // reserved
  const router = useRouter();
  const [tab, setTab] = useState("overview");

  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: fetchSummary,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-6 animate-spin text-[var(--lux-moss)]" />
          <span className="text-xs font-semibold uppercase tracking-widest text-[var(--lux-moss)] opacity-60">Syncing site telemetry...</span>
        </div>
      </div>
    );
  }

  if (error || !data || !data.project) {
    return <NoProjectAvailable onRetry={() => window.location.reload()} />;
  }

  return <OwnerDashboardContent data={data} tab={tab} setTab={setTab} />;
}

function OwnerDashboardContent({ data, tab, setTab }: { data: ProjectSummary, tab: string, setTab: (t: string) => void }) {
  const router = useRouter();
  const m = useProjectModel(data.project);

  return (
    <div className="flex flex-1 flex-col gap-6 pb-8 animate-fadeIn max-w-[1200px] mx-auto w-full">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <span className="font-medium text-[var(--lux-deep)] truncate">{m.name}</span>
      </nav>

      <div className="rounded-[20px] border border-[var(--lux-line)] bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--lux-deep)] leading-tight truncate">{m.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--lux-moss)] opacity-80">
              <span className="inline-flex items-center gap-2"><Building2 className="size-4" strokeWidth={1.5} /> {m.organization}</span>
              <span className="inline-flex items-center gap-2"><MapPin className="size-4" strokeWidth={1.5} /> {m.location}</span>
            </div>
          </div>
          <StatusBadge status={m.status} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <HeroProgressCard percent={m.progress} note="On schedule" />
          <HeroStat label="Days on Site" value={String(m.daysOnSite)} unit="days" />
          <HeroStat label="Days Left" value={String(m.daysLeft)} unit="days" accent />
          <HeroStat label="Amount Paid" value={inr(m.amountPaid)} />
          <HeroStat label="Total Budget" value={inr(m.totalBudget)} />
        </div>
      </div>

      <div className="bg-white rounded-[16px] p-1.5 border border-[var(--lux-line)] shadow-sm">
        <nav className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={
                  active
                    ? "bg-[var(--lux-ink)] text-white rounded-[12px] px-4 py-2 text-xs sm:text-sm font-medium flex items-center gap-2 shadow-sm transition-all select-none cursor-pointer shrink-0"
                    : "text-[var(--lux-moss)] hover:text-[var(--lux-deep)] hover:bg-[var(--lux-paper)] rounded-[12px] px-3.5 py-2 text-xs sm:text-sm font-medium flex items-center gap-2 transition-all select-none cursor-pointer shrink-0"
                }
              >
                {t.key === "overview" && active ? (
                  <svg className="size-4 shrink-0 fill-white" viewBox="0 0 24 24">
                    <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                  </svg>
                ) : (
                  <Icon className={active ? "size-4 text-white" : "size-4 opacity-70"} strokeWidth={1.75} />
                )}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-2">
        {tab === "overview" ? <OverviewTab m={m} />
          : tab === "milestones" ? <MilestonesTab milestones={m.milestones} />
          : tab === "payments" ? <PaymentsTab payments={m.payments} />
          : tab === "documents" ? <DocumentsTab documents={DOCUMENTS} />
          : tab === "photos" ? <PhotosTab photos={PHOTOS} />
          : tab === "updates" ? <UpdatesTab updates={UPDATES} />
          : <ActivityLogTab activity={ACTIVITY} />}
      </div>
    </div>
  );
}

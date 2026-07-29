"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, MapPin, ChevronRight } from "lucide-react";
import type { Project } from "@/lib/projects";
import { inr, useProjectModel, TABS, DOCUMENTS, PHOTOS, UPDATES, ACTIVITY } from "./detail/data";
import { StatusBadge, HeroStat, HeroProgressCard } from "./detail/shared";
import OverviewTab from "./detail/OverviewTab";
import MilestonesTab from "./detail/MilestonesTab";
import PaymentsTab from "./detail/PaymentsTab";
import DocumentsTab from "./detail/DocumentsTab";
import PhotosTab from "./detail/PhotosTab";
import UpdatesTab from "./detail/UpdatesTab";
import ActivityLogTab from "./detail/ActivityLogTab";

export default function ProjectDetailView({ project }: { project: Project }) {
  const router = useRouter();
  const m = useProjectModel(project);
  const [tab, setTab] = useState("overview");

  return (
    <div className="flex flex-1 flex-col gap-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px]">
        <button type="button" onClick={() => router.push("/admin-projects")} className="font-medium text-[#9CA3AF] hover:text-[#374151] transition-colors cursor-pointer">Projects</button>
        <ChevronRight className="size-4 text-[#C7CBD1]" />
        <span className="font-bold text-[#111111] truncate">{m.name}</span>
      </nav>

      <div className="rounded-xl border border-[#E8EAED] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight truncate">{m.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5"><Building2 className="size-4 text-[#2E6BD6]" strokeWidth={1.75} /> {m.organization}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-[#2E6BD6]" strokeWidth={1.75} /> {m.location}</span>
            </div>
          </div>
          <StatusBadge status={m.status} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={m.progress} note="On schedule" />
          <HeroStat label="Days on Site" value={String(m.daysOnSite)} unit="days" />
          <HeroStat label="Days Left" value={String(m.daysLeft)} unit="days" accent />
          <HeroStat label="Amount Paid" value={inr(m.amountPaid)} />
          <HeroStat label="Total Budget" value={inr(m.totalBudget)} />
        </div>
      </div>

      <div className="bg-white rounded-2xl p-1.5 border border-[#E5E7EB] shadow-sm">
        <nav className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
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
                    ? "bg-[#D9822B] text-white rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm transition-all select-none cursor-pointer shrink-0"
                    : "text-[#374151] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium flex items-center gap-2 transition-all select-none cursor-pointer shrink-0"
                }
              >
                {t.key === "overview" && active ? (
                  <svg className="size-4 shrink-0 fill-white" viewBox="0 0 24 24">
                    <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                  </svg>
                ) : (
                  <Icon className={active ? "size-4 text-white" : "size-4 text-[#4B5563]"} strokeWidth={1.75} />
                )}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {tab === "overview" ? <OverviewTab m={m} />
        : tab === "milestones" ? <MilestonesTab milestones={m.milestones} />
        : tab === "payments" ? <PaymentsTab payments={m.payments} />
        : tab === "documents" ? <DocumentsTab documents={DOCUMENTS} />
        : tab === "photos" ? <PhotosTab photos={PHOTOS} />
        : tab === "updates" ? <UpdatesTab updates={UPDATES} />
        : <ActivityLogTab activity={ACTIVITY} />}
    </div>
  );
}

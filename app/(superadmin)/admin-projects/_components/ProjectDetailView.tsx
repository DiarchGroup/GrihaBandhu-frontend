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
        <button type="button" onClick={() => router.push("/admin-dashboard")} className="font-medium text-[#9CA3AF] hover:text-[#374151] transition-colors cursor-pointer">Home</button>
        <ChevronRight className="size-4 text-[#C7CBD1]" />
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

      <div className="rounded-lg border border-[#E8EAED] bg-white px-2 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <nav className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`relative inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-3 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active ? "text-[#2E6BD6]" : "text-[#6B7280] hover:text-[#374151]"
                }`}
              >
                <Icon className="size-4" strokeWidth={1.75} /> {t.label}
                {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#2E6BD6]" />}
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

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Hash, User, Phone, Copy, Check, ChevronRight, CalendarDays, Home, CircleDollarSign, Pencil } from "lucide-react";
import type { Project } from "@/lib/projects";
import { inr, useProjectModel, TABS, DOCUMENTS, PHOTOS, UPDATES, ACTIVITY, PLANNER_SUGGESTIONS, MATERIALS, FLOOR_PLANS } from "./detail/data";
import { HeroStat, HeroProgressCard, GoldButton } from "./detail/shared";
import AddProjectModal from "./AddProjectModal";
import OverviewTab from "./detail/OverviewTab";
import MilestonesTab from "./detail/MilestonesTab";
import PaymentsTab from "./detail/PaymentsTab";
import AiPlannerTab from "./detail/AiPlannerTab";
import MaterialsTab from "./detail/MaterialsTab";
import BoqTab from "./detail/BoqTab";
import FloorPlansTab from "./detail/FloorPlansTab";
import DocumentsTab from "./detail/DocumentsTab";
import PhotosTab from "./detail/PhotosTab";
import UpdatesTab from "./detail/UpdatesTab";
import ActivityLogTab from "./detail/ActivityLogTab";

export default function ProjectDetailView({
  project, onSaved,
}: {
  project: Project;
  // Refetches the project after an edit so the header and stats update.
  onSaved?: () => Promise<void> | void;
}) {
  const router = useRouter();
  const m = useProjectModel(project);
  const [tab, setTab] = useState("overview");
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="flex flex-1 flex-col gap-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => router.push("/admin-projects")}
          className="inline-flex items-center font-medium text-white/55 transition-colors hover:text-white cursor-pointer"
        >
          Project
        </button>
        <ChevronRight className="size-3.5 text-white/30" />
        <span className="truncate font-semibold text-white">{m.name}</span>
      </nav>

      <div className="flex flex-col gap-4">
        {/* Title left, Edit right — the action sits on the title's baseline so it
            stays visible without scrolling to the Overview panel. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="font-[Canela,serif] text-[24px] font-bold leading-none tracking-tight text-white! lg:text-[28px]">
              {m.name}
            </h1>
          </div>
          <GoldButton onClick={() => setEditOpen(true)}>
            <Pencil className="size-3.5" strokeWidth={2} /> Edit Project
          </GoldButton>
        </div>

        {/* Who the project is for, how to reach them, and the id it's keyed on
            for support requests and API calls. */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-white">
            <User className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2} />
            {m.customer}
          </span>
          {/* Placeholder: the project payload carries no phone number yet. */}
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-white/60">
            <Phone className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
            XXXXXXXXXX
          </span>
          <div className="text-[12.5px] text-white/60">
            <CopyableId id={m.projectId} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={m.progress} note="On Schedule" />
          <HeroStat label="Days on site" value={String(m.daysOnSite)} icon={<Home className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Days left" value={String(m.daysLeft)} icon={<CalendarDays className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Amount paid" value={inr(m.amountPaid)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Total budget" value={inr(m.totalBudget)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
        </div>
      </div>

      {/* Gold capsule tab bar, mirroring the dashboard navbar's pill nav. */}
      <div className="rounded-full border border-[#C9A24D]/40 bg-[#0F0E0D] p-1.5 shadow-[0_0_26px_-8px_rgba(201,162,77,0.35)]">
        <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 select-none items-center gap-2 rounded-full px-4 py-2 text-[12.5px] transition-colors cursor-pointer ${
                  active
                    ? "bg-[#241E12] text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/60"
                    : "text-white/70 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Icon className="size-3.5 shrink-0" strokeWidth={1.75} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {tab === "overview" ? <OverviewTab m={m} projectId={project.id} projectName={project.name} />
        : tab === "milestones" ? <MilestonesTab milestones={m.milestones} />
        : tab === "payments" ? <PaymentsTab projectId={project.id} />
        : tab === "ai-planner" ? <AiPlannerTab suggestions={PLANNER_SUGGESTIONS} progress={m.progress} />
        : tab === "materials" ? <MaterialsTab materials={MATERIALS} />
        : tab === "boq" ? <BoqTab projectId={project.id} />
        : tab === "floor-plans" ? <FloorPlansTab plans={FLOOR_PLANS} />
        : tab === "documents" ? <DocumentsTab documents={DOCUMENTS} />
        : tab === "photos" ? <PhotosTab photos={PHOTOS} />
        : tab === "updates" ? <UpdatesTab updates={UPDATES} />
        : <ActivityLogTab activity={ACTIVITY} />}

      <AddProjectModal
        open={editOpen}
        editProject={project}
        onClose={() => setEditOpen(false)}
        onSaved={onSaved}
      />
    </div>
  );
}

// The project id with a copy control. Monospace, since it's an identifier to be
// read character by character rather than prose.
function CopyableId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  // Nothing to copy when the model reports the id as absent.
  if (id === "—") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Hash className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} /> —
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <Hash className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
      <span className="font-mono text-[12px] text-white/70">{id}</span>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(id);
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          } catch {
            // Clipboard is unavailable over plain HTTP and when the permission
            // is denied — the id stays selectable either way.
          }
        }}
        aria-label={copied ? "Project id copied" : "Copy project id"}
        title={copied ? "Copied" : "Copy project id"}
        className="grid size-6 shrink-0 place-items-center rounded-md text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
      >
        {copied
          ? <Check className="size-3.5 text-[#4ADE80]" strokeWidth={2.25} />
          : <Copy className="size-3.5" strokeWidth={1.75} />}
      </button>
    </span>
  );
}

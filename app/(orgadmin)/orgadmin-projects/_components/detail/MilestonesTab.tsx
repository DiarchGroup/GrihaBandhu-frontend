"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { 
  Milestone as MilestoneIcon, 
  Plus, 
  CheckCircle2, 
  Loader2 
} from "lucide-react";
import { TabSection, GoldButton, StatusBadge } from "./shared";
import AddMilestoneModal, { type MilestoneItem } from "./AddMilestoneModal";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { cn } from "@/lib/utils";

// Sample initial milestones for projects that don't have custom ones yet
const DEFAULT_MILESTONES = (pid: string): MilestoneItem[] => [
  {
    id: "ms-1",
    projectId: pid,
    title: "Site Preparation & Foundation",
    description: "Excavation, soil compaction, anti-termite treatment, and PCC plinth footing.",
    status: "Completed",
    progress: 100,
    sortOrder: 1,
  },
  {
    id: "ms-2",
    projectId: pid,
    title: "Ground Floor RCC Slab Casting",
    description: "Reinforcement steel tying, shuttering inspection, and high-grade concrete casting.",
    status: "In Progress",
    progress: 60,
    sortOrder: 2,
  },
  {
    id: "ms-3",
    projectId: pid,
    title: "Brickwork & Partition Walls",
    description: "Autoclaved aerated concrete blockwork and primary lintel casting across all zones.",
    status: "Pending",
    progress: 0,
    sortOrder: 3,
  },
];

export default function MilestonesTab({ projectId }: { projectId?: string }) {
  const projectAccess = useOptionalProjectAccess();
  const effectiveProjectId = (projectId || projectAccess?.projectId || "demo").trim();

  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadMilestones = useCallback(async () => {
    setLoading(true);
    let loadedItems: MilestoneItem[] = [];

    // 1. Try local storage cache first for instant feedback
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(`gb_milestones_${effectiveProjectId}`);
        if (cached) {
          loadedItems = JSON.parse(cached);
        }
      } catch {}
    }

    // 2. Try fetching from the backend API
    try {
      const res = await fetch(`/api/v1/projects/${encodeURIComponent(effectiveProjectId)}/milestones`, {
        cache: "no-store",
      }).catch(() => null);

      if (res && res.ok) {
        const apiData = await res.json();
        if (Array.isArray(apiData) && apiData.length > 0) {
          // Merge API data with any local user-added milestones
          const apiIds = new Set(apiData.map((m: any) => m.id));
          const localOnly = loadedItems.filter((m) => !apiIds.has(m.id));
          loadedItems = [...apiData, ...localOnly];
        }
      }
    } catch {}

    // 3. Fallback to default sample if completely empty
    if (loadedItems.length === 0) {
      loadedItems = DEFAULT_MILESTONES(effectiveProjectId);
    }

    // Sort by sortOrder
    loadedItems.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    setMilestones(loadedItems);
    setLoading(false);
  }, [effectiveProjectId]);

  useEffect(() => {
    loadMilestones();
  }, [loadMilestones]);

  const handleCreated = (newMilestone: MilestoneItem) => {
    setMilestones((prev) => {
      const updated = [...prev, newMilestone].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      return updated;
    });
    showToast(`Milestone "${newMilestone.title}" added successfully!`);
  };

  const stats = useMemo(() => {
    const total = milestones.length;
    const completed = milestones.filter(
      (m) => m.status.toLowerCase().includes("complete") || m.status.toLowerCase().includes("done") || m.progress === 100
    ).length;
    const inProgress = milestones.filter(
      (m) => m.status.toLowerCase().includes("progress") || (m.progress > 0 && m.progress < 100)
    ).length;
    const pending = total - completed - inProgress;

    const avgProgress = total > 0 
      ? Math.round(milestones.reduce((acc, m) => acc + (m.progress || 0), 0) / total) 
      : 0;

    return { total, completed, inProgress, pending, avgProgress };
  }, [milestones]);

  const nextSortOrder = useMemo(() => {
    if (milestones.length === 0) return 1;
    return Math.max(...milestones.map((m) => m.sortOrder || 0)) + 1;
  }, [milestones]);

  return (
    <div className="space-y-6">
      <TabSection
        title="Construction Milestones"
        icon={<MilestoneIcon className="size-4" strokeWidth={1.75} />}
        action={
          <GoldButton onClick={() => setAddModalOpen(true)}>
            <Plus className="size-3.5" />
            <span>Add Milestone</span>
          </GoldButton>
        }
      >
        <div className="p-4 sm:p-5 space-y-6">
          {/* Summary Metric Header */}
          {milestones.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 p-4 rounded-xl border border-white/[0.06] bg-[#121110]">
              <div className="flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                  Overall Completion
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-[Canela,serif] text-[22px] font-bold text-[#22C55E]">
                    {stats.avgProgress}%
                  </span>
                  <span className="text-[11px] text-white/40">avg stage</span>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                  Total Stages
                </span>
                <span className="mt-1 font-[Canela,serif] text-[22px] font-bold text-white!">
                  {stats.total}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                  In Progress
                </span>
                <span className="mt-1 font-[Canela,serif] text-[22px] font-bold text-[#C9A24D]">
                  {stats.inProgress}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                  Completed
                </span>
                <span className="mt-1 font-[Canela,serif] text-[22px] font-bold text-[#22C55E]">
                  {stats.completed}
                </span>
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="size-6 animate-spin text-[#C9A24D]" />
            </div>
          ) : milestones.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center gap-3.5 px-5 pb-12 pt-8 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-white/[0.05] text-[#C9A24D] ring-1 ring-white/[0.08]">
                <MilestoneIcon className="size-5" strokeWidth={1.75} />
              </span>
              <p className="text-[15px] font-semibold text-white/80">No milestones yet</p>
              <p className="max-w-sm text-[12.5px] leading-relaxed text-white/45">
                Track site progress, stage sign-offs, and construction deliverables for this project.
              </p>
              <div className="mt-2">
                <GoldButton onClick={() => setAddModalOpen(true)}>
                  <Plus className="size-3.5" />
                  <span>Add First Milestone</span>
                </GoldButton>
              </div>
            </div>
          ) : (
            /* Milestone List */
            <div className="space-y-3.5">
              {milestones.map((m, idx) => {
                const isComplete =
                  m.status.toLowerCase().includes("complete") ||
                  m.status.toLowerCase().includes("done") ||
                  m.progress === 100;
                const isInProgress =
                  m.status.toLowerCase().includes("progress") ||
                  (m.progress > 0 && m.progress < 100);

                return (
                  <div
                    key={m.id || idx}
                    className="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#131211] p-4 sm:p-5 transition-all duration-200 hover:border-[#C9A24D]/35 hover:bg-[#161514]"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Left: Index badge & Title/Description */}
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.05] font-mono text-[12px] font-bold text-[#C9A24D] ring-1 ring-white/10">
                          {m.sortOrder || idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-[Canela,serif] text-[15.5px] font-bold text-white! leading-tight">
                            {m.title}
                          </h3>

                          {m.description && (
                            <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60 line-clamp-2">
                              {m.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Center: Status Badge */}
                      <div className="flex items-center justify-start sm:justify-center shrink-0 sm:px-6">
                        <StatusBadge status={m.status} />
                      </div>

                      {/* Right: Only digit and percentage sign */}
                      <div className="flex items-center justify-end shrink-0 sm:min-w-[60px]">
                        <span
                          className={cn(
                            "font-mono text-[14px] font-bold tabular-nums",
                            isComplete
                              ? "text-[#22C55E]"
                              : isInProgress
                              ? "text-[#C9A24D]"
                              : "text-white/40"
                          )}
                        >
                          {m.progress}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </TabSection>

      {/* Add Milestone Modal */}
      <AddMilestoneModal
        open={addModalOpen}
        projectId={effectiveProjectId}
        nextSortOrder={nextSortOrder}
        onClose={() => setAddModalOpen(false)}
        onCreated={handleCreated}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-2.5 rounded-full border border-[#C9A24D]/50 bg-[#121110] px-4 py-2 text-[12.5px] font-medium text-white shadow-[0_10px_30px_rgba(0,0,0,0.8),0_0_15px_rgba(201,162,77,0.25)] animate-fadeIn">
          <CheckCircle2 className="size-4 text-[#22C55E]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

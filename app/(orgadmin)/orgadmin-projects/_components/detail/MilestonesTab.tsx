"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Milestone as MilestoneIcon,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ListChecks,
  Plus,
  Loader2,
  Eye,
  Pencil,
} from "lucide-react";

import { TabSection, GoldButton } from "./shared";
import CreateConstructionMilestonesModal from "./CreateConstructionMilestonesModal";
import EditConstructionMilestoneModal from "./EditConstructionMilestoneModal";
import ViewConstructionMilestoneModal from "./ViewConstructionMilestoneModal";

import {
  getConstructionMilestones,
  type ConstructionMilestone,
} from "@/lib/projects";

type MilestonesTabProps = {
  projectId: string;
};

function MilestoneBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Completed: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/25",
    "In Progress": "bg-[#FACC15]/10 text-[#FACC15] ring-[#FACC15]/30",
    "Not Started": "bg-white/[0.05] text-white/55 ring-white/[0.12]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${
        styles[status] ??
        "bg-white/[0.05] text-white/55 ring-white/[0.12]"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          status === "Completed"
            ? "bg-[#22C55E]"
            : status === "In Progress"
              ? "bg-[#FACC15]"
              : "bg-white/40"
        }`}
      />
      {status}
    </span>
  );
}

function Th({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`sticky top-0 z-10 bg-[#191817] px-2 py-3.5 text-center align-middle font-semibold ${className}`}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td
      className={`px-2 py-4 align-middle text-center ${className}`}
    >
      {children}
    </td>
  );
}

function Placeholder({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: "error";
}) {
  return (
    <div
      className={`px-5 pb-8 pt-2 text-center text-[13px] ${
        tone === "error" ? "text-[#F04438]" : "text-white/45"
      }`}
    >
      {children}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  disabled = false,
  variant,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant: "edit" | "view";
}) {
  const styles =
    variant === "edit"
      ? "bg-white/[0.06] text-white/70 ring-white/[0.08] hover:bg-white/[0.10] hover:text-white"
      : "bg-[#D2B27A] text-white hover:bg-[#C4A166]";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-sm px-3 text-[12px] font-semibold ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${styles}`}
    >
      {children}
    </button>
  );
}

export default function MilestonesTab({
  projectId,
}: MilestonesTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [milestones, setMilestones] = useState<ConstructionMilestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<ConstructionMilestone | null>(null);
  const [viewing, setViewing] = useState<ConstructionMilestone | null>(null);

  const loadMilestones = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getConstructionMilestones(projectId);
      setMilestones(
        [...data].sort((a, b) => a.sort_order - b.sort_order),
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load construction milestones.",
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);

    getConstructionMilestones(projectId)
      .then((data) => {
        if (active) {
          setMilestones(
            [...data].sort((a, b) => a.sort_order - b.sort_order),
          );
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load construction milestones.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [projectId]);

  const completed = milestones.filter(
    (milestone) => milestone.status === "Completed",
  ).length;

  const inProgress = milestones.filter(
    (milestone) => milestone.status === "In Progress",
  ).length;

  const nextMilestone = milestones.find(
    (milestone) => milestone.status !== "Completed",
  );

  const completionPercentage =
    milestones.length > 0
      ? Math.round((completed / milestones.length) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-5">
      <TabSection
        title="Construction Milestones"
        icon={<MilestoneIcon className="size-4" strokeWidth={1.75} />}
        action={
          <GoldButton onClick={() => setFormOpen(true)}>
            <Plus className="size-3.5" strokeWidth={2.5} />
            Add Milestone
          </GoldButton>
        }
      >
        {loading ? (
          <Placeholder>
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              Loading construction milestones...
            </span>
          </Placeholder>
        ) : error ? (
          <Placeholder tone="error">
            <p role="alert">{error}</p>
            <button
              type="button"
              onClick={() => void loadMilestones()}
              className="mt-3 text-[#C9A24D] underline"
            >
              Retry
            </button>
          </Placeholder>
        ) : milestones.length === 0 ? (
          <Placeholder>
            No construction milestones have been added yet.
          </Placeholder>
        ) : (
          <div className="overflow-x-auto pb-4">
            <table className="w-full min-w-[900px] table-fixed border-separate border-spacing-0 text-center">
              <colgroup>
                {Array.from({ length: 5 }, (_, i) => (
                  <col key={i} className="w-1/5" />
                ))}
              </colgroup>

              <thead>
                <tr className="text-[12px] font-semibold text-[#C9A24D]">
                  <Th className="rounded-l-xl">Milestone</Th>
                  <Th>Due date</Th>
                  <Th>Status</Th>
                  <Th>Order</Th>
                  <Th className="rounded-r-xl">Actions</Th>
                </tr>
              </thead>

              <tbody>
                {milestones.map((milestone, index) => {
                  const cell = `transition-colors group-hover:bg-white/[0.05] ${
                    index % 2 === 1 ? "bg-white/[0.022]" : ""
                  }`;

                  return (
                    <tr
                      key={milestone.id}
                      className="group text-[12.5px]"
                    >
                      <Td className={`${cell} font-medium text-white`}>
                       <div className="flex items-center justify-center">
                        <span className="break-words">
                         {milestone.title}
                       </span>
                     </div>
                   </Td>

                      <Td className={`${cell} text-white/55`}>
                        <span className="inline-flex items-center justify-center gap-2">
                          <CalendarDays className="size-3.5 shrink-0 text-white/35" />
                          {milestone.date_label || "—"}
                        </span>
                      </Td>

                      <Td className={cell}>
                        <div className="flex justify-center">
                          <MilestoneBadge status={milestone.status} />
                        </div>
                      </Td>

                      <Td className={`${cell} text-white/55`}>
                        {milestone.sort_order}
                      </Td>

                      <Td className={cell}>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <ActionButton
                            variant="edit"
                            onClick={() => setEditing(milestone)}
                          >
                            <Pencil className="size-3.5" />
                            Edit
                          </ActionButton>

                          <ActionButton
                            variant="view"
                            onClick={() => setViewing(milestone)}
                          >
                            <Eye className="size-3.5" />
                            View
                          </ActionButton>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </TabSection>

      <TabSection
        title="Milestone Overview"
        icon={<ListChecks className="size-4" strokeWidth={1.75} />}
      >
        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/45">
                Total milestones
              </span>
              <ListChecks className="size-4 text-[#C9A24D]" />
            </div>
            <p className="mt-3 text-2xl font-semibold text-white">
              {loading ? "—" : milestones.length}
            </p>
            <p className="mt-1 text-[11px] text-white/35">
              Scheduled stages
            </p>
          </div>

          <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.035] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/45">Completed</span>
              <CheckCircle2 className="size-4 text-[#22C55E]" />
            </div>
            <p className="mt-3 text-2xl font-semibold text-[#22C55E]">
              {loading ? "—" : completed}
            </p>
            <p className="mt-1 text-[11px] text-white/35">
              Finished stages
            </p>
          </div>

          <div className="rounded-xl border border-[#C9A24D]/15 bg-[#C9A24D]/[0.035] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/45">In progress</span>
              <Clock3 className="size-4 text-[#E5C158]" />
            </div>
            <p className="mt-3 text-2xl font-semibold text-[#E5C158]">
              {loading ? "—" : inProgress}
            </p>
            <p className="mt-1 text-[11px] text-white/35">
              Currently active
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
            <span className="text-xs text-white/45">
              Completion rate
            </span>
            <p className="mt-3 text-2xl font-semibold text-white">
              {loading ? "—" : `${completionPercentage}%`}
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#22C55E] transition-all"
                style={{
                  width: loading ? "0%" : `${completionPercentage}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="mx-4 mb-4 rounded-xl border border-[#C9A24D]/15 bg-[#C9A24D]/[0.035] p-4 sm:mx-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
            Next milestone
          </p>

          {loading ? (
            <p className="mt-3 text-xs text-white/45">
              Loading next milestone...
            </p>
          ) : error ? (
            <p className="mt-3 text-xs text-red-400">
              Could not load the next milestone.
            </p>
          ) : nextMilestone ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  {nextMilestone.title}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-white/45">
                  <CalendarDays className="size-3.5" />
                  {nextMilestone.date_label || "—"}
                </p>
              </div>
              <MilestoneBadge status={nextMilestone.status} />
            </div>
          ) : (
            <p className="mt-3 text-xs text-white/45">
              All milestones have been completed, or no milestones have been added.
            </p>
          )}
        </div>
      </TabSection>

      <CreateConstructionMilestonesModal
        open={formOpen}
        projectId={projectId}
        onClose={() => setFormOpen(false)}
        onCreated={() => {
          void loadMilestones();
        }}
      />

      <EditConstructionMilestoneModal
        open={editing !== null}
        projectId={projectId}
        milestone={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          void loadMilestones();
        }}
      />

      <ViewConstructionMilestoneModal
        open={viewing !== null}
        milestone={viewing}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
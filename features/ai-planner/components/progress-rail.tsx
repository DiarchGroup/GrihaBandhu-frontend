"use client";

import { cn } from "@/lib/utils";
import {
  FIELD_LABELS,
  PLANNER_STEPS,
  type PlannerFieldId,
} from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

// Driven by PLANNER_STEPS rather than a hardcoded list, so adding a step here is
// one entry in that array. A completed pill is a shortcut to editing it.
export function ProgressRail({
  answers,
  activeStepId,
  onEdit,
}: {
  answers: PlannerAnswers;
  activeStepId?: PlannerFieldId;
  onEdit: (field: PlannerFieldId) => void;
}) {
  return (
    <div className="hidden lg:flex items-center gap-1.5">
      {PLANNER_STEPS.map((step) => {
        const done = answers[step.id] !== undefined;
        const active = step.id === activeStepId;

        return (
          <button
            key={step.id}
            type="button"
            disabled={!done}
            onClick={() => onEdit(step.id)}
            title={done ? `Change: ${step.question}` : step.question}
            className={cn(
              "px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide transition-all select-none",
              active
                ? "bg-[#613689] text-white shadow-inner border border-white/25"
                : done
                  ? "text-[#2B0A45] bg-[#2B0A45]/8 hover:bg-[#2B0A45]/15 cursor-pointer"
                  : "text-zinc-400 cursor-default"
            )}
          >
            {FIELD_LABELS[step.id]}
          </button>
        );
      })}
    </div>
  );
}

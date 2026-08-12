"use client";

import { cn } from "@/lib/utils";
import {
  FIELD_LABELS,
  PLANNER_STEPS,
  type PlannerFieldId,
} from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

// Terser than FIELD_LABELS, which also feeds sentence text ("Still need: …")
// where the plural reads better. Only the chips differ — the rest fall back.
const CHIP_LABELS: Partial<Record<PlannerFieldId, string>> = {
  bhk: "Bedroom",
  floors: "Floor",
  specials: "Rooms",
};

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
    // Wraps to a second line rather than scrolling: the canvas is wide but the
    // eight chips don't fit its narrower widths on one row.
    <div className="flex flex-wrap items-center gap-2">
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
              // transition-[color,border-color,box-shadow] rather than
              // transition-colors, which doesn't cover the glow.
              "px-4 py-2 rounded-xl text-[12px] font-semibold tracking-wide border transition-[color,border-color,box-shadow] duration-200 select-none",
              // Answered chips carry the gold border + glow too, so progress is
              // legible at a glance; the active step just glows harder.
              active
                ? "border-[#C9923B] bg-[#241E12] text-[#C9A24D] shadow-[0_0_18px_-2px_rgba(201,146,59,0.55)]"
                : done
                  ? "border-[#C9923B]/55 bg-[#1C1710] text-[#C9A24D]/90 shadow-[0_0_12px_-4px_rgba(201,146,59,0.40)] hover:border-[#C9923B] hover:text-[#C9A24D] hover:shadow-[0_0_18px_-2px_rgba(201,146,59,0.55)] cursor-pointer"
                  : "border-white/[0.06] bg-[#111112] text-white/30 cursor-default"
            )}
          >
            {CHIP_LABELS[step.id] ?? FIELD_LABELS[step.id]}
          </button>
        );
      })}
    </div>
  );
}

"use client";

import { cn } from "@/lib/utils";
import {
  FIELD_LABELS,
  PLANNER_STEPS,
  type PlannerFieldId,
} from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

export function ProgressRail({
  answers,
  activeStepId,
  onEdit,
}: {
  answers: PlannerAnswers;
  activeStepId?: PlannerFieldId;
  onEdit: (field: PlannerFieldId) => void;
}) {
  const totalSteps = PLANNER_STEPS.length;
  // If activeStepId is undefined, it means we're on the review step (which is totalSteps + 1)
  const isReviewActive = !activeStepId && Object.keys(answers).length >= totalSteps;
  
  const currentIndex = activeStepId 
    ? PLANNER_STEPS.findIndex(s => s.id === activeStepId) 
    : isReviewActive ? totalSteps : 0;
    
  const currentLabel = activeStepId 
    ? FIELD_LABELS[activeStepId] 
    : isReviewActive ? "Review" : "";

  return (
    <div className="w-full flex flex-col gap-4 mb-6">
      {/* Visual Line Indicator */}
      <div className="relative w-full h-4 flex items-center">
        {/* Background track */}
        <div className="absolute left-0 right-0 h-[1px] bg-white/10 z-0" />
        
        {/* Active track (progress fill) */}
        <div 
          className="absolute left-0 h-[1px] bg-[#C9A24D]/50 z-0 transition-all duration-500 ease-out" 
          style={{ width: `${(currentIndex / totalSteps) * 100}%` }}
        />

        {/* Dots */}
        <div className="absolute left-0 right-0 flex justify-between items-center z-10">
          {PLANNER_STEPS.map((step, index) => {
            const isDone = answers[step.id] !== undefined;
            const isActive = step.id === activeStepId;
            const isPast = isDone && !isActive;
            const isClickable = isDone || isActive;

            return (
              <button
                key={step.id}
                type="button"
                disabled={!isClickable}
                onClick={() => onEdit(step.id)}
                title={FIELD_LABELS[step.id]}
                aria-label={`${FIELD_LABELS[step.id]}${isDone ? " - edit" : ""}`}
                aria-current={isActive ? "step" : undefined}
                className="group relative flex items-center justify-center size-4 outline-none cursor-pointer disabled:cursor-default"
              >
                <div 
                  className={cn(
                    "rounded-full transition-all duration-300",
                    isActive ? "size-2.5 bg-[#C9A24D] shadow-[0_0_10px_rgba(201,162,77,0.5)]" 
                    : isPast ? "size-2 bg-[#C9A24D]/60 hover:bg-[#C9A24D]" 
                    : "size-1.5 bg-white/20"
                  )} 
                />
              </button>
            );
          })}
          
          {/* Review Dot */}
          <div className="relative flex items-center justify-center size-4">
             <div 
                className={cn(
                  "rounded-full transition-all duration-300",
                  isReviewActive ? "size-2.5 bg-[#C9A24D] shadow-[0_0_10px_rgba(201,162,77,0.5)]" 
                  : "size-1.5 bg-white/20"
                )} 
              />
          </div>
        </div>
      </div>

      {/* Text Context */}
      <div className="flex flex-col">
        <span className="text-white/40 text-[11px] font-mono tracking-widest uppercase mb-0.5">
          Step {currentIndex + 1} of {totalSteps + 1}
        </span>
        <span className="text-white text-[15px] font-semibold tracking-wide">
          {currentLabel}
        </span>
      </div>
    </div>
  );
}


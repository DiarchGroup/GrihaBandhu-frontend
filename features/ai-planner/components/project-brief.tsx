"use client";

import { Edit2 } from "lucide-react";
import { PLANNER_STEPS, type PlannerFieldId, FIELD_LABELS } from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

export function ProjectBrief({
  answers,
  onEdit,
}: {
  answers: PlannerAnswers;
  onEdit: (field: PlannerFieldId) => void;
}) {
  return (
    <div className="animate-fadeIn w-full max-w-4xl mx-auto pb-20 flex flex-col items-center">
      <div className="flex flex-col items-center text-center mb-10 mt-8">
        <h3 className="font-[Canela,serif] text-[28px] sm:text-[34px] text-white mb-2">Your home brief</h3>
        <p className="text-[13px] text-white/50">
          Tap anything to change it. Once the plan is drawn you can revise each floor on its own.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3 mb-12 max-w-3xl">
        {PLANNER_STEPS.map((step) => {
          const value = answers[step.id];
          if (value === undefined) return null;

          let displayValue = "";
          if (Array.isArray(value)) {
            displayValue = value.length > 0 ? value.join(", ") : "None";
          } else {
            const option = 'options' in step ? step.options?.find((o: any) => o.value === value || String(o.value) === String(value)) : undefined;
            displayValue = option ? option.label : String(value);
          }

          return (
            <button 
              key={step.id}
              onClick={() => onEdit(step.id)}
              title={`Edit ${FIELD_LABELS[step.id]}`}
              className="group flex items-center gap-2 bg-[#121214]/80 backdrop-blur-sm border border-white/10 rounded-full px-5 py-2.5 hover:bg-[#161618] hover:border-[#C9A24D]/50 hover:shadow-[0_0_15px_rgba(201,162,77,0.15)] transition-all duration-300 cursor-pointer"
            >
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider">
                {FIELD_LABELS[step.id]}
              </span>
              <span className="text-[14px] font-bold text-white group-hover:text-[#C9A24D] transition-colors">
                {displayValue}
              </span>
              <Edit2 className="size-3 text-white/20 group-hover:text-[#C9A24D]/60 transition-colors ml-1" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

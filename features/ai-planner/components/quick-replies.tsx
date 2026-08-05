"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_DRAWINGS, type PlannerStep } from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

// The chip tray for the current step. Writes deterministically into the answers
// object — there is no LLM extraction pass anywhere in this flow.
export function QuickReplies({
  step,
  answers,
  isEditing,
  disabled,
  onAnswer,
  onSkip,
  onCancelEdit,
}: {
  step: PlannerStep;
  answers: PlannerAnswers;
  isEditing: boolean;
  disabled: boolean;
  onAnswer: (value: string | string[] | number, label: string) => void;
  onSkip: () => void;
  onCancelEdit: () => void;
}) {
  const existing = answers[step.id];

  const [selected, setSelected] = useState<string[]>(() => toArray(existing));
  const [text, setText] = useState(() =>
    typeof existing === "string" ? existing : ""
  );

  // Re-seed when the step changes (including when an edit targets an old one).
  useEffect(() => {
    setSelected(toArray(existing));
    setText(typeof existing === "string" ? existing : "");
  }, [step.id, existing]);

  const floors = answers.floors ?? 1;
  // Only the drawingTypes step is budget-constrained: the backend renders one
  // image per floor × type, serially.
  const typeBudget =
    step.id === "drawingTypes"
      ? Math.max(1, Math.floor(MAX_DRAWINGS / Math.max(1, floors)))
      : Infinity;

  return (
    <div className="shrink-0 border-t border-[#ECE6DD] bg-white/70 backdrop-blur-sm p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 font-mono">
          {isEditing ? "Changing your answer" : "Pick one"}
        </p>
        {isEditing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-zinc-700"
          >
            <X className="size-3" />
            Cancel
          </button>
        )}
      </div>

      {step.kind === "text" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = text.trim();
            if (value) onAnswer(value, value);
          }}
          className="flex gap-2"
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={step.placeholder}
            disabled={disabled}
            className="flex-1 h-10 rounded-full border border-[#ECE6DD] bg-white px-4 text-[13px] text-[#111827] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#2B0A45]/20 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={disabled || !text.trim()}
            className="h-10 px-4 rounded-full bg-[#2B0A45] text-white text-[12px] font-semibold disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            Save
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {step.options.map((option) => {
            const isSelected = selected.includes(option.value);
            const atBudget =
              step.kind === "multi" && !isSelected && selected.length >= typeBudget;

            return (
              <button
                key={option.value}
                type="button"
                disabled={disabled || atBudget}
                title={atBudget ? `At most ${typeBudget} for ${floors} floor(s)` : option.hint}
                onClick={() => {
                  if (step.kind === "single") {
                    const value = step.numeric ? Number(option.value) : option.value;
                    onAnswer(value, option.label);
                    return;
                  }
                  setSelected((prev) =>
                    prev.includes(option.value)
                      ? prev.filter((v) => v !== option.value)
                      : [...prev, option.value]
                  );
                }}
                className={cn(
                  "px-3.5 py-2 rounded-full border text-[12.5px] font-semibold transition-all",
                  isSelected
                    ? "border-[#2B0A45] bg-[#2B0A45] text-white shadow-sm"
                    : "border-[#ECE6DD] bg-white text-[#374151] hover:border-zinc-300",
                  (disabled || atBudget) && "opacity-40 cursor-not-allowed"
                )}
              >
                {option.label}
                {option.hint && !isSelected && (
                  <span className="ml-1.5 text-[11px] font-normal text-zinc-400">
                    {option.hint}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {step.kind === "multi" && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || selected.length === 0}
            onClick={() =>
              onAnswer(
                selected,
                selected
                  .map(
                    (value) =>
                      step.options.find((o) => o.value === value)?.label ?? value
                  )
                  .join(", ")
              )
            }
            className="h-9 px-4 rounded-full bg-[#2B0A45] text-white text-[12px] font-semibold flex items-center gap-1.5 disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            <Check className="size-3.5" />
            Confirm {selected.length > 0 && `(${selected.length})`}
          </button>

          {step.noneLabel && (
            // "None" is a real answer: it stores [], which counts as answered.
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAnswer([], step.noneLabel!)}
              className="h-9 px-4 rounded-full border border-[#ECE6DD] bg-white text-[12px] font-semibold text-zinc-500 hover:text-zinc-800 disabled:opacity-50"
            >
              {step.noneLabel}
            </button>
          )}
        </div>
      )}

      {!step.required && (
        <button
          type="button"
          disabled={disabled}
          onClick={onSkip}
          className="text-[11px] font-semibold text-zinc-400 hover:text-zinc-700 disabled:opacity-50"
        >
          Skip this
        </button>
      )}
    </div>
  );
}

function toArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

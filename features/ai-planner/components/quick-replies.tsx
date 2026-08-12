"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { type PlannerStep } from "../lib/planner-steps";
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

  // No step is budget-constrained any more: the planner renders one floor plan
  // per floor, and `floors` is capped by the step's own options.
  return (
    // Sits inline in the chat column rather than pinned below it, so answering
    // scrolls with the transcript instead of anchoring to the rail's floor.
    <div className="px-6 pb-2 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-white/40 font-mono">
          {isEditing ? "Changing your answer" : "Pick one"}
        </p>
        {isEditing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="flex items-center gap-1 text-[11px] font-semibold text-white/40 hover:text-white cursor-pointer"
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
            className="flex-1 h-10 rounded-full border border-zinc-800 bg-[#18181A] px-4 text-[13px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#C9923B]/60 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={disabled || !text.trim()}
            className="h-10 px-4 rounded-full bg-gradient-to-b from-[#E3C077] to-[#C9923B] text-black text-[12px] font-semibold cursor-pointer disabled:bg-[#18181A] disabled:from-[#18181A] disabled:to-[#18181A] disabled:text-white/25 disabled:cursor-not-allowed"
          >
            Save
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {step.options.map((option) => {
            const isSelected = selected.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                disabled={disabled}
                title={option.hint}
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
                    ? "border-[#C9923B] bg-[#241E12] text-[#C9A24D]"
                    : "border-zinc-800 bg-[#18181A] text-white/80 hover:border-[#C9923B]/50",
                  disabled && "opacity-40 cursor-not-allowed"
                )}
              >
                {option.label}
                {option.hint && !isSelected && (
                  <span className="ml-1.5 text-[11px] font-normal text-white/40">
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
            className="h-9 px-4 rounded-full bg-gradient-to-b from-[#E3C077] to-[#C9923B] text-black text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:from-[#18181A] disabled:to-[#18181A] disabled:text-white/25 disabled:cursor-not-allowed"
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
              className="h-9 px-4 rounded-full border border-zinc-800 bg-[#18181A] text-[12px] font-semibold text-white/60 hover:text-white hover:border-[#C9923B]/50 cursor-pointer disabled:opacity-50"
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
          className="text-[11px] font-semibold text-white/40 hover:text-white cursor-pointer disabled:opacity-50"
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

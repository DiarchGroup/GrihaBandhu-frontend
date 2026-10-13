"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { type PlannerStep, type PlannerFieldId } from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

const STEP_HINTS: Partial<Record<PlannerFieldId, string>> = {
  plotSize: "Enter plot dimensions (e.g. 30x40)",
  bhk: "Choose the core family capacity.",
  floors: "Determine the vertical spread.",
  kitchen: "Select your preferred cooking layout.",
  specials: "Pick as many as you like, or add your own.",
  features: "Select architectural features.",
  vastu: "Vastu compliance level.",
  budget: "Set your approximate budget.",
};

function StepPreview({ stepId }: { stepId: PlannerFieldId }) {
  // Simple abstract visualizations based on step
  switch (stepId) {
    case "bhk":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-bedroom.webp"
            alt="Bedroom Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "floors":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-floors.webp"
            alt="Multi-level Home Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "plotSize":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-plotsize.webp"
            alt="Plot Dimensions Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "features":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-features.webp"
            alt="Architectural Features"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "kitchen":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-kitchen.webp"
            alt="Kitchen Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "specials":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-theater.webp"
            alt="Special Rooms Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "vastu":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-vastu.webp"
            alt="Vastu Shastra Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    case "budget":
      return (
        <div className="relative w-full h-full flex items-center justify-center animate-fadeIn">
          <img
            src="/customer/ai-planner-budget.webp"
            alt="Budget Architecture"
            className="w-full h-full object-cover object-center drop-shadow-[0_0_25px_rgba(201,146,59,0.2)]"
          />
        </div>
      );
    default:
      return <div className="text-white/5 flex flex-col items-center gap-2"><div className="size-32 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center"><div className="size-16 rounded-full border border-white/20" /></div></div>;
  }
}

function formatPlotSizeValue(prevVal: string, newVal: string): string {
  // If deleting text, do not force auto-insertion of *
  if (newVal.length < prevVal.length) {
    return newVal;
  }

  // 1) When user types a number followed by space/x/X/* (e.g. "80 ", "80x", "80*")
  if (!prevVal.includes("*")) {
    const matchFirstNum = newVal.match(/^(\d+)[\s*xX]+$/);
    if (matchFirstNum) {
      return `${matchFirstNum[1]} * `;
    }
  }

  // 2) If user types 'x' or 'X' anywhere, convert to ' * '
  if (newVal.includes("x") || newVal.includes("X")) {
    return newVal.replace(/\s*[xX]\s*/g, " * ");
  }

  return newVal;
}

export function QuickReplies({
  step,
  answers,
  isEditing,
  disabled,
  onAnswer,
  onSkip,
  onBack,
  onCancelEdit,
}: {
  step: PlannerStep;
  answers: PlannerAnswers;
  isEditing: boolean;
  disabled: boolean;
  onAnswer: (value: string | string[] | number, label: string) => void;
  onSkip: () => void;
  onBack?: () => void;
  onCancelEdit: () => void;
}) {
  const existing = answers[step.id];

  const [selected, setSelected] = useState<string[]>(() => toArray(existing));
  const [text, setText] = useState(() =>
    typeof existing === "string" ? existing : ""
  );

  const [custom, setCustom] = useState("");

  useEffect(() => {
    setSelected(toArray(existing));
    setText(typeof existing === "string" ? existing : "");
    setCustom("");
  }, [step.id, existing]);

  // A multi step also offers whatever the user typed in themselves, so a
  // restored answer outside the preset list still shows as a selected chip.
  const options =
    step.kind === "text"
      ? []
      : [
          ...step.options,
          ...(step.kind === "multi"
            ? selected
                .filter((value) => !step.options.some((o) => o.value === value))
                .map((value) => ({ value, label: value, hint: undefined }))
            : []),
        ];

  // Long lists (special rooms) get smaller chips so they stay on one screen.
  const compact = options.length > 8;

  const addCustom = () => {
    const value = custom.trim();
    if (!value || step.kind !== "multi") return;
    const preset = step.options.find(
      (o) => o.value.toLowerCase() === value.toLowerCase() || o.label.toLowerCase() === value.toLowerCase()
    );
    const next = preset?.value ?? value;
    setSelected((prev) => (prev.includes(next) ? prev : [...prev, next]));
    setCustom("");
  };

  const handleContinue = () => {
    if (step.kind === "text") {
      const value = text.trim();
      if (value) onAnswer(value, value);
    } else if (step.kind === "single") {
      if (selected.length > 0) {
        const option = step.options.find(o => o.value === selected[0]);
        if (option) {
          const val = step.numeric ? Number(option.value) : option.value;
          onAnswer(val, option.label);
        }
      }
    } else if (step.kind === "multi") {
      if (selected.length > 0) {
        onAnswer(
          selected,
          selected.map((value) => step.options.find((o) => o.value === value)?.label ?? value).join(", ")
        );
      } else if (step.noneLabel) {
        onAnswer([], step.noneLabel);
      }
    }
  };

  const isContinueEnabled = () => {
    if (disabled) return false;
    if (step.kind === "text") return text.trim().length > 0;
    if (step.kind === "single") return selected.length > 0;
    if (step.kind === "multi") return selected.length > 0 || !!step.noneLabel;
    return false;
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">

      {/* Left Column: Interactive Input */}
      <div className="flex flex-col">
        {/* Question Header */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex flex-col gap-2">
            {isEditing && (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-[#C9A24D] uppercase tracking-widest font-bold mb-1">
                <span className="size-1.5 rounded-full bg-[#C9A24D] animate-pulse" />
                Editing
              </span>
            )}
            <h3 className="text-[36px] sm:text-[46px] lg:text-[52px] font-[Canela,serif] text-white leading-[1.05] tracking-tight">
              {step.question}
            </h3>
            {STEP_HINTS[step.id] && (
              <p className="mt-2 text-[13px] text-white/50 font-medium">
                {STEP_HINTS[step.id]}
              </p>
            )}
          </div>

          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              aria-label="Cancel editing"
              className="shrink-0 size-10 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Input Area */}
        <div className="mb-10">
          {step.kind === "text" ? (
            <div className="relative max-w-sm">
              <input
                value={text}
                onChange={(event) => {
                  const val = event.target.value;
                  if (step.id === "plotSize") {
                    setText((prev) => formatPlotSizeValue(prev, val));
                  } else {
                    setText(val);
                  }
                }}
                placeholder={step.placeholder}
                disabled={disabled}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isContinueEnabled()) {
                    e.preventDefault();
                    handleContinue();
                  }
                }}
                className="w-full h-16 rounded-xl border border-white/10 bg-[#121214]/80 backdrop-blur-md px-5 text-[24px] font-bold text-white placeholder:text-white/20 focus:outline-none focus:border-[#C9A24D]/50 focus:ring-1 focus:ring-[#C9A24D]/20 transition-all disabled:opacity-50"
              />
            </div>
          ) : (
            <div className={cn("flex flex-wrap", compact ? "gap-2" : "gap-3")}>
              {options.map((option) => {
                const isSelected = selected.includes(option.value);
                // Simplify label by stripping long descriptions, e.g. "1 BHK" -> "1 BHK"
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (step.kind === "single") {
                        setSelected([option.value]);
                      } else {
                        setSelected((prev) =>
                          prev.includes(option.value)
                            ? prev.filter((v) => v !== option.value)
                            : [...prev, option.value]
                        );
                      }
                    }}
                    className={cn(
                      "relative group text-left rounded-xl border transition-all duration-300 ease-out flex flex-col justify-center",
                      compact ? "px-3.5 py-2.5" : "px-5 py-4 min-w-[120px]",
                      isSelected
                        ? "border-[#C9A24D] bg-[#C9A24D]/10"
                        : "border-white/10 bg-transparent hover:bg-white/5 hover:border-white/20",
                      disabled && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "size-4 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                        step.kind === "single" ? "" : "rounded-md",
                        isSelected ? "border-[#C9A24D] bg-[#C9A24D]" : "border-white/20"
                      )}>
                        {isSelected && <Check className="size-2.5 text-black" strokeWidth={3} />}
                      </div>
                      <span className={cn(
                        "font-bold tracking-tight transition-colors duration-300",
                        compact ? "text-[14px]" : "text-[16px]",
                        isSelected ? "text-[#C9A24D]" : "text-white"
                      )}>
                        {option.label}
                      </span>
                    </div>
                    {option.hint && (
                      <span className="mt-1 pl-7 text-[12px] text-white/40">{option.hint}</span>
                    )}
                  </button>
                );
              })}
              {step.kind === "multi" && (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-white/15 pl-4 pr-2 min-h-[44px]">
                  <input
                    value={custom}
                    maxLength={40}
                    disabled={disabled}
                    onChange={(event) => setCustom(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addCustom();
                      }
                    }}
                    placeholder="Something else..."
                    aria-label="Add your own"
                    className="w-40 bg-transparent text-[15px] font-medium text-white placeholder:text-white/30 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addCustom}
                    disabled={disabled || !custom.trim()}
                    aria-label="Add"
                    className="size-8 rounded-full border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:border-white/30 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Area */}
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              disabled={disabled}
              aria-label="Previous question"
              className="size-12 rounded-full border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/5 cursor-pointer disabled:opacity-50 transition-all"
            >
              <ArrowLeft className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleContinue}
            disabled={!isContinueEnabled()}
            className="h-12 min-w-[160px] px-6 rounded-full bg-[#C9A24D] text-black text-[14px] font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed transition-all hover:bg-[#D4A34A]"
          >
            {step.kind === "multi" && selected.length === 0 && step.noneLabel
              ? `${step.noneLabel}, continue`
              : "Continue"}
            <ArrowRight className="size-4 ml-1" />
          </button>

          {!step.required && (
            <button
              type="button"
              disabled={disabled}
              onClick={onSkip}
              className="text-[13px] font-medium text-white/40 hover:text-white cursor-pointer disabled:opacity-50 transition-colors"
            >
              Skip
            </button>
          )}
        </div>
      </div>

      {/* Right Column: Visual Preview */}
      <div className="hidden lg:flex items-center justify-center bg-[#121214] rounded-3xl border border-[#C9923B]/80 p-0 min-h-[360px] max-h-[420px] -mt-6 lg:-mt-10 w-full overflow-hidden shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
        <StepPreview stepId={step.id} />
      </div>
    </div>
  );
}

function toArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

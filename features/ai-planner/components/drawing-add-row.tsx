"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Check,
  Droplets,
  Loader2,
  Compass,
  Building2,
  Zap,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DRAWING_TYPE_LABELS,
  postPlannerDrawing,
  type DrawingType,
} from "../lib/api";

// The types the planner deliberately does not render up front. Electrical,
// plumbing and vastu are EDITS of this floor's finished plan, so they can only be
// drawn once it exists; elevation is the façade and draws from text. Offering
// them here, one floor at a time, is what keeps any single request short.
const ON_DEMAND: {
  type: DrawingType;
  icon: React.ElementType;
  hint: string;
}[] = [
  { type: "electrical", icon: Zap, hint: "Circuits & points" },
  { type: "plumbing", icon: Droplets, hint: "Lines & drainage" },
  { type: "vastu", icon: Compass, hint: "Zone compliance" },
  { type: "elevation", icon: Building2, hint: "Façade view" },
];

// Attaches to an AI-planner floor-plan card. `existing` is the set of drawing
// types already rendered for THIS floor, so a type is offered once and then reads
// as done rather than silently redrawing on a second click.
export default function DrawingAddRow({
  projectId,
  sessionId,
  floor,
  existing,
  onGenerated,
}: {
  projectId: string;
  sessionId: string;
  floor: string;
  existing: ReadonlySet<string>;
  onGenerated: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<DrawingType | null>(null);

  const generate = useMutation({
    mutationFn: (drawingType: DrawingType) =>
      postPlannerDrawing(projectId, { sessionId, floor, drawingType }),
    onMutate: (drawingType: DrawingType) => {
      setError(null);
      setPending(drawingType);
    },
    onSuccess: () => onGenerated(),
    onError: (err: unknown) =>
      setError(
        err instanceof Error ? err.message : "Could not generate that drawing."
      ),
    onSettled: () => setPending(null),
  });

  const doneCount = ON_DEMAND.filter((d) => existing.has(d.type)).length;

  return (
    <div className="mt-5 -mx-4 px-4 pt-5 border-t border-dashed border-[#ECE6DD]">
      {/* Section head: label carries the floor, the counter carries progress. */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-full bg-[#2B0A45]/[0.06]">
            <Sparkles className="size-2.5 text-[#2B0A45]" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8F8A94]">
            Add to {floor}
          </span>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-[#A8A3AD]">
          {doneCount}/{ON_DEMAND.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {ON_DEMAND.map(({ type, icon: Icon, hint }) => {
          const done = existing.has(type);
          const busy = pending === type;
          const dimmed = pending !== null && !busy;
          return (
            <button
              key={type}
              type="button"
              // Any in-flight render blocks the rest: each is a full image call
              // upstream, and firing several at once is what earns a rate limit.
              disabled={done || pending !== null}
              onClick={() => generate.mutate(type)}
              title={
                done
                  ? `${DRAWING_TYPE_LABELS[type]} already generated for ${floor}`
                  : `Generate the ${DRAWING_TYPE_LABELS[type].toLowerCase()} drawing from this floor plan`
              }
              className={cn(
                "group/tile relative flex items-center gap-2.5 overflow-hidden rounded-[14px] border px-2.5 py-2 text-left transition-all duration-300",
                done
                  ? "border-[#10B981]/20 bg-[#10B981]/[0.05] cursor-default"
                  : busy
                    ? "border-[#2B0A45]/25 bg-[#2B0A45]/[0.04]"
                    : "border-[#ECE6DD] bg-[#FCFAF6] hover:border-[#2B0A45]/25 hover:bg-white hover:shadow-[0_6px_16px_rgba(43,10,69,0.07)] hover:-translate-y-[1px] active:translate-y-0",
                dimmed && "opacity-40 cursor-not-allowed"
              )}
            >
              {/* Soft pulse marks the one tile that's rendering. No custom
                  keyframes in globals.css, so this stays on Tailwind builtins. */}
              {busy ? (
                <span className="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/60 to-transparent" />
              ) : null}

              <span
                className={cn(
                  "relative flex size-7 shrink-0 items-center justify-center rounded-[9px] border transition-colors",
                  done
                    ? "border-[#10B981]/25 bg-white text-[#047857]"
                    : busy
                      ? "border-[#2B0A45]/20 bg-white text-[#2B0A45]"
                      : "border-[#ECE6DD] bg-white text-[#65606B] group-hover/tile:border-[#2B0A45]/20 group-hover/tile:text-[#2B0A45]"
                )}
              >
                {busy ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : done ? (
                  <Check className="size-3.5" />
                ) : (
                  <Icon className="size-3.5" />
                )}
              </span>

              <span className="relative min-w-0 flex-1">
                <span
                  className={cn(
                    "block truncate text-[12px] font-semibold leading-tight transition-colors",
                    done
                      ? "text-[#047857]"
                      : "text-[#0D0B0E] group-hover/tile:text-[#2B0A45]"
                  )}
                >
                  {DRAWING_TYPE_LABELS[type]}
                </span>
                <span className="mt-0.5 block truncate text-[10px] font-medium leading-tight text-[#A8A3AD]">
                  {busy ? "Drawing…" : done ? "Added" : hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {pending ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] leading-tight text-[#65606B]">
          <Loader2 className="size-3 shrink-0 animate-spin text-[#2B0A45]" />
          Drawing the {DRAWING_TYPE_LABELS[pending].toLowerCase()} from this floor
          plan — around a minute.
        </p>
      ) : null}
      {error ? (
        <p className="mt-2.5 flex items-start gap-1.5 rounded-[10px] bg-red-50 px-2.5 py-2 text-[11px] leading-tight text-red-700">
          <AlertCircle className="mt-px size-3 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

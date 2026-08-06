"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Loader2, Sparkles } from "lucide-react";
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
const ON_DEMAND: DrawingType[] = [
  "electrical",
  "plumbing",
  "vastu",
  "elevation",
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

  return (
    <div className="mt-4 pt-4 border-t border-[#ECE6DD]">
      <span className="text-[10px] font-bold uppercase tracking-widest text-[#A8A3AD]">
        Add a drawing for {floor}
      </span>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {ON_DEMAND.map((type) => {
          const done = existing.has(type);
          const busy = pending === type;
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
                "h-8 px-3 rounded-full border text-[11.5px] font-semibold transition-colors flex items-center gap-1.5",
                done
                  ? "border-[#ECE6DD] bg-[#FCFAF6] text-[#A8A3AD]"
                  : "border-[#ECE6DD] bg-white text-[#2B0A45] hover:border-zinc-300",
                pending !== null && !busy && "opacity-40 cursor-not-allowed"
              )}
            >
              {busy ? (
                <Loader2 className="size-3 animate-spin" />
              ) : done ? (
                <Check className="size-3" />
              ) : (
                <Sparkles className="size-3" />
              )}
              {DRAWING_TYPE_LABELS[type]}
            </button>
          );
        })}
      </div>
      {pending ? (
        <p className="mt-2 text-[11px] text-[#65606B]">
          Drawing the {DRAWING_TYPE_LABELS[pending].toLowerCase()} from this floor
          plan — around a minute.
        </p>
      ) : null}
      {error ? <p className="mt-2 text-[11px] text-red-600">{error}</p> : null}
    </div>
  );
}

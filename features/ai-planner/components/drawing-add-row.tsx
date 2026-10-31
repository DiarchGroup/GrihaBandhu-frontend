"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { refreshPlannerNotifications } from "../lib/job-notifications";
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
import { isDemoProject } from "@/lib/demo";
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
  dark,
}: {
  projectId: string;
  sessionId: string;
  floor: string;
  existing: ReadonlySet<string>;
  onGenerated: () => void;
  /** Dark/gold skin, for the dark designs page. */
  dark?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<DrawingType | null>(null);
  const isDemo = isDemoProject(projectId);

  const queryClient = useQueryClient();
  const generate = useMutation({
    mutationFn: (drawingType: DrawingType) =>
      postPlannerDrawing(projectId, { sessionId, floor, drawingType }),
    onMutate: (drawingType: DrawingType) => {
      setError(null);
      setPending(drawingType);
    },
    onSuccess: () => {
      refreshPlannerNotifications(queryClient);
      onGenerated();
    },
    onError: (err: unknown) =>
      setError(
        err instanceof Error ? err.message : "Could not generate that drawing.",
      ),
    onSettled: () => setPending(null),
  });

  const doneCount = ON_DEMAND.filter((d) => existing.has(d.type)).length;

  return (
    <div
      className={cn(
        "mt-5 -mx-4 px-4 pt-5 border-t border-dashed",
        dark ? "border-white/[0.10]" : "border-[#ECE6DD]",
      )}
    >
      {/* Section head: label carries the floor, the counter carries progress. */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-full",
              dark ? "bg-[#C9A24D]/12" : "bg-[#2B0A45]/[0.06]",
            )}
          >
            <Sparkles
              className={cn(
                "size-2.5",
                dark ? "text-[#C9A24D]" : "text-[#2B0A45]",
              )}
            />
          </span>
          <span
            className={cn(
              "text-[10px] font-bold uppercase tracking-[0.14em]",
              dark ? "text-white/45" : "text-[#8F8A94]",
            )}
          >
            Add to {floor}
          </span>
        </div>
        <span
          className={cn(
            "font-mono text-[10px] tabular-nums",
            dark ? "text-white/35" : "text-[#A8A3AD]",
          )}
        >
          {doneCount}/{ON_DEMAND.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {ON_DEMAND.map(({ type, icon: Icon, hint }) => {
          const done = existing.has(type);
          const busy = pending === type;
          const isDisabled = done || pending !== null || isDemo;
          const dimmed = (pending !== null && !busy) || isDemo;
          return (
            <button
              key={type}
              type="button"
              // Disabled for done items, pending renders, or demo projects
              disabled={isDisabled}
              onClick={() => generate.mutate(type)}
              title={
                isDemo
                  ? "Drawing generation is disabled in Demo Project mode"
                  : done
                    ? `${DRAWING_TYPE_LABELS[type]} already generated for ${floor}`
                    : `Generate the ${DRAWING_TYPE_LABELS[type].toLowerCase()} drawing from this floor plan`
              }
              className={cn(
                "group/tile relative flex items-center gap-2.5 overflow-hidden rounded-[14px] border px-2.5 py-2 text-left transition-all duration-300",
                dark
                  ? done
                    ? "border-[#10B981]/25 bg-[#10B981]/[0.08] cursor-default"
                    : busy
                      ? "border-[#C9A24D]/40 bg-[#241E12]"
                      : isDemo
                        ? "border-white/5 bg-white/[0.02] cursor-not-allowed opacity-45"
                        : "border-white/[0.09] bg-[#17161A] hover:border-[#C9A24D]/45 hover:bg-[#1D1B19] hover:-translate-y-[1px] active:translate-y-0"
                  : done
                    ? "border-[#10B981]/20 bg-[#10B981]/[0.05] cursor-default"
                    : busy
                      ? "border-[#2B0A45]/25 bg-[#2B0A45]/[0.04]"
                      : isDemo
                        ? "border-zinc-200 bg-zinc-100/50 cursor-not-allowed opacity-45"
                        : "border-[#ECE6DD] bg-[#FCFAF6] hover:border-[#2B0A45]/25 hover:bg-white hover:shadow-[0_6px_16px_rgba(43,10,69,0.07)] hover:-translate-y-[1px] active:translate-y-0",
                dimmed && "opacity-45 cursor-not-allowed",
              )}
            >
              {/* Soft pulse marks the one tile that's rendering. No custom
                  keyframes in globals.css, so this stays on Tailwind builtins. */}
              {busy ? (
                <span
                  className={cn(
                    "pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-r from-transparent to-transparent",
                    dark ? "via-white/10" : "via-white/60",
                  )}
                />
              ) : null}

              <span
                className={cn(
                  "relative flex size-7 shrink-0 items-center justify-center rounded-[9px] border transition-colors",
                  dark
                    ? done
                      ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#6EE7B7]"
                      : busy
                        ? "border-[#C9A24D]/40 bg-white/[0.06] text-[#C9A24D]"
                        : "border-white/[0.09] bg-white/[0.04] text-white/60 group-hover/tile:border-[#C9A24D]/40 group-hover/tile:text-[#C9A24D]"
                    : done
                      ? "border-[#10B981]/25 bg-white text-[#047857]"
                      : busy
                        ? "border-[#2B0A45]/20 bg-white text-[#2B0A45]"
                        : "border-[#ECE6DD] bg-white text-[#65606B] group-hover/tile:border-[#2B0A45]/20 group-hover/tile:text-[#2B0A45]",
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
                    dark
                      ? done
                        ? "text-[#6EE7B7]"
                        : "text-white group-hover/tile:text-[#C9A24D]"
                      : done
                        ? "text-[#047857]"
                        : "text-[#0D0B0E] group-hover/tile:text-[#2B0A45]",
                  )}
                >
                  {DRAWING_TYPE_LABELS[type]}
                </span>
                <span
                  className={cn(
                    "mt-0.5 block truncate text-[10px] font-medium leading-tight",
                    dark ? "text-white/40" : "text-[#A8A3AD]",
                  )}
                >
                  {busy ? "Drawing…" : done ? "Added" : hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {pending ? (
        <p
          className={cn(
            "mt-2.5 flex items-center gap-1.5 text-[11px] leading-tight",
            dark ? "text-white/55" : "text-[#65606B]",
          )}
        >
          <Loader2
            className={cn(
              "size-3 shrink-0 animate-spin",
              dark ? "text-[#C9A24D]" : "text-[#2B0A45]",
            )}
          />
          Drawing the {DRAWING_TYPE_LABELS[pending].toLowerCase()} from this
          floor plan - around a minute.
        </p>
      ) : null}
      {error ? (
        <p
          className={cn(
            "mt-2.5 flex items-start gap-1.5 rounded-[10px] px-2.5 py-2 text-[11px] leading-tight",
            dark ? "bg-[#F04438]/12 text-[#FCA5A5]" : "bg-red-50 text-red-700",
          )}
        >
          <AlertCircle className="mt-px size-3 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

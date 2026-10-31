"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { refreshPlannerNotifications } from "../lib/job-notifications";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { postPlannerDrawing, type PlannerPlan } from "../lib/api";

// A floor whose image failed used to vanish: ask for two storeys, get one
// drawing, and nothing said the other was missing. The plan lists every floor it
// covers, so the gap is visible here and one click redraws just that floor —
// far cheaper than re-running the whole plan, which would also redraw the ones
// that already worked.
export default function MissingFloors({
  projectId,
  sessionId,
  plan,
  drawingFloor,
  onGenerated,
}: {
  projectId: string;
  sessionId: string | null;
  plan: PlannerPlan;
  // Non-null while the automatic pass is still working through the floors.
  drawingFloor: string | null;
  onGenerated: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const drawn = new Set(
    plan.drawings
      .filter((d) => d.drawingType === "floor-plan")
      .map((d) => d.floor),
  );
  const missing = plan.floors.filter((floor) => !drawn.has(floor));

  const queryClient = useQueryClient();
  const generate = useMutation({
    mutationFn: (floor: string) =>
      postPlannerDrawing(projectId, {
        sessionId: sessionId ?? "",
        floor,
        drawingType: "floor-plan",
      }),
    onMutate: (floor: string) => {
      setError(null);
      setPending(floor);
    },
    onSuccess: () => {
      refreshPlannerNotifications(queryClient);
      onGenerated();
    },
    onError: (err: unknown) =>
      setError(
        err instanceof Error ? err.message : "Could not render that floor.",
      ),
    onSettled: () => setPending(null),
  });

  // Nothing to act on without a session to attach the drawing to.
  if (!sessionId) return null;

  // The automatic pass draws floors one at a time, so mid-pass every floor it has
  // not reached yet is "missing". Report progress instead of alarm; whatever is
  // still absent once the pass ends is a real gap.
  if (drawingFloor) {
    const done = plan.floors.length - missing.length;
    return (
      <div className="rounded-2xl border border-[#C9923B]/45 bg-[#121214] p-4 flex items-center gap-2.5">
        <Loader2 className="size-4 shrink-0 animate-spin text-[#C9A24D]" />
        <p className="text-[13px] text-white/70">
          Drawing {drawingFloor.toLowerCase()} - {done} of {plan.floors.length}{" "}
          done. Each floor is drawn separately, so this takes about a minute
          apiece.
        </p>
      </div>
    );
  }

  if (missing.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#C9923B]/45 bg-[#241E12] p-4">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="size-4 mt-0.5 shrink-0 text-[#B45309]" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-[#7A4A08]">
            {missing.length === 1
              ? `The ${missing[0].toLowerCase()} drawing didn't come through.`
              : `${missing.length} floor drawings didn't come through.`}
          </p>
          <p className="mt-0.5 text-[12px] text-[#8A6520]">
            The plan covers {plan.floors.length} floor
            {plan.floors.length === 1 ? "" : "s"}. Render the missing ones
            individually - the drawings you already have are kept.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {missing.map((floor) => {
              const busy = pending === floor;
              return (
                <button
                  key={floor}
                  type="button"
                  // One at a time: each is a full image call upstream, and firing
                  // several at once is what earns a rate limit.
                  disabled={pending !== null}
                  onClick={() => generate.mutate(floor)}
                  className={cn(
                    "h-8 px-3 rounded-full border border-[#C9923B]/50 bg-[#18181A] text-[11.5px] font-semibold text-[#C9A24D] transition-colors hover:border-[#C9923B] cursor-pointer flex items-center gap-1.5",
                    pending !== null &&
                      !busy &&
                      "opacity-40 cursor-not-allowed",
                  )}
                >
                  {busy ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Sparkles className="size-3" />
                  )}
                  {busy ? `Drawing ${floor}…` : floor}
                </button>
              );
            })}
          </div>
          {error ? (
            <p className="mt-2 text-[11px] text-red-600">{error}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { cn } from "@/lib/utils";
import { usePlanner } from "../hooks/use-planner";
import { ChatPanel } from "./chat-panel";
import { Composer } from "./composer";
import { DrawingGallery } from "./drawing-gallery";
import MissingFloors from "./missing-floors";
import { GenerateProgress } from "./generate-progress";
import { PlanSummary } from "./plan-summary";
import { ProgressRail } from "./progress-rail";
import { QuickReplies } from "./quick-replies";
import { FIELD_LABELS, PLANNER_STEPS } from "../lib/planner-steps";
import { PageHeaderMeta } from "@/components/ui/page-header";

export function PlannerShell() {
  const { projectId } = useProjectAccess();
  const [toastText, setToastText] = useState<string | null>(null);
  const showToast = (message: string) => {
    setToastText(message);
    setTimeout(() => setToastText(null), 3500);
  };

  const {
    state,
    plan,
    drawingFloor,
    step,
    ready,
    missing,
    isRestoring,
    isReplying,
    answer,
    skip,
    edit,
    cancelEdit,
    sendMessage,
    generate,
    stopWaiting,
    checkForPlan,
    clear,
  } = usePlanner();

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<Record<string, any>>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const projectName =
    project && !isForbidden(project)
      ? (project.project?.projectName ??
        project.project?.project_name ??
        project.project?.name ??
        project.projectName ??
        project.project_name ??
        project.name ??
        "")
      : "";

  const isGenerating = state.phase === "generating";
  const canClear =
    !isGenerating &&
    (plan != null ||
      state.sessionId != null ||
      Object.keys(state.answers).length > 0 ||
      state.phase === "failed" ||
      state.phase === "aborted" ||
      state.phase === "done");

  async function handleGenerate() {
    if (!ready) {
      showToast(`Still need: ${missing.map((f) => FIELD_LABELS[f]).join(", ")}.`);
      return;
    }
    await generate();
  }

  function handleClear() {
    if (
      !window.confirm(
        "Start over with a blank interview? Your current answers and plan will be cleared here. Past plans stay saved on the project."
      )
    ) {
      return;
    }
    clear();
    showToast("Planner cleared — answer the questions to generate a new plan.");
  }

  return (
    <div className="flex flex-col h-full bg-black font-sans">
      {/* --- HERO --- */}
      {/* Flush full-width band: no card, border or glow — the title sits on the
          page's own black surface, divided from the workspace by a hairline.
          Built inline rather than via PageHeader: its `dark` variant stacks the
          metadata under the title inside the left column, so there's no slot
          that puts the project on the title's right at the hero's edge. */}
      <div className="shrink-0 border-b border-[#C9923B]/25 px-4 sm:px-6 md:px-8 pt-5 pb-5 flex items-center justify-between gap-6">
        <h1
          className="font-bold tracking-[-0.03em] break-words min-w-0 font-[Canela,serif] leading-[1.05] -mt-1 text-[24px] sm:text-[34px] lg:text-[42px]"
          // Inline, not a utility class: `.dashboard-portal h1` sets a dark ink
          // colour and outranks a single Tailwind class.
          style={{ color: "#E5C158" }}
        >
          AI Studio
        </h1>
        {/* PageHeaderMeta lays its label/value out with flex, so the children are
            nudged to the end here — `text-right` alone wouldn't move them. */}
        <div className="shrink-0 [&>div]:items-end [&>div>div]:justify-end">
          <PageHeaderMeta dark label="Project" value={projectName || "None"} />
        </div>
      </div>

      {/* --- WORKSPACE --- */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Chat: stacked above the canvas on phones, a fixed left rail from md up
            (was lg — tablets stacked it, which read as "not on the left"). */}
        <div className="w-full md:w-[380px] lg:w-[420px] shrink-0 md:border-r border-b md:border-b-0 border-[#C9923B]/25 bg-[#0B0B0C] flex flex-col max-h-[60vh] md:max-h-none">
          {/* One scrolling column: transcript, the current step's replies, then
              the actions — so answering pushes the flow up naturally. */}
          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
            <ChatPanel
              messages={state.transcript}
              isReplying={isReplying}
              onEdit={edit}
            />

            {step && (
              <QuickReplies
                step={step}
                answers={state.answers}
                isEditing={state.editing !== null}
                disabled={isGenerating}
                onAnswer={(value, label) => answer(step.id, value, label)}
                onSkip={() => skip(step.id)}
                onCancelEdit={cancelEdit}
              />
            )}

            <div className="mt-auto px-6 pt-4 pb-2 space-y-3">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || !ready}
                title={
                  ready
                    ? "Generate the plan and drawings"
                    : `Answer these first: ${missing.map((f) => FIELD_LABELS[f]).join(", ")}`
                }
                className={cn(
                  "h-12 w-full rounded-2xl text-[13px] font-semibold tracking-wide flex items-center justify-center gap-2 transition-colors",
                  isGenerating || !ready
                    ? "bg-[#18181A] text-white/30 cursor-not-allowed"
                    : "bg-gradient-to-b from-[#E3C077] to-[#C9923B] text-black hover:from-[#F0D293] hover:to-[#D9A24B] cursor-pointer"
                )}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    {plan ? "Regenerate your plan" : "Generate now your plan"}
                  </>
                )}
              </button>

              {canClear && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear answers and plan, then start a new interview"
                  className="h-12 w-full rounded-2xl text-[13px] font-medium tracking-wide flex items-center justify-center gap-2 border border-zinc-800 bg-[#18181A] text-white/70 hover:border-[#C9923B]/50 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  Start over
                </button>
              )}
            </div>
          </div>

          <Composer
            disabled={isGenerating}
            placeholder={
              isGenerating ? "Generating your plan…" : "Ask anything about your build…"
            }
            onSend={sendMessage}
          />
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto bg-[#0A0A0B] p-5 sm:p-8">
          {/* Step chips head the canvas, above the results they summarise. Outside
              the state switch below so they persist across every phase. */}
          <div className="mb-6">
            <ProgressRail
              answers={state.answers}
              activeStepId={step?.id}
              onEdit={edit}
            />
          </div>

          {/* Full width — no centred cap, so plans and drawings use the whole canvas. */}
          <div className="w-full">
            {isRestoring && !plan ? (
              <div className="flex h-[40vh] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="size-6 animate-spin text-[#C9A24D]" />
                  <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">
                    Restoring your last plan…
                  </span>
                </div>
              </div>
            ) : isGenerating ? (
              <GenerateProgress onStopWaiting={stopWaiting} />
            ) : state.phase === "aborted" ? (
              <Notice
                title="Your plan may still be finishing"
                body="You stopped waiting, but generation continues on our side and the result is saved. Check whether it landed."
                actionLabel="Check for plan"
                onAction={checkForPlan}
              />
            ) : state.phase === "failed" ? (
              <Notice
                title="Generation didn't complete"
                body={state.error ?? "Something went wrong."}
                actionLabel="Try again"
                onAction={handleGenerate}
              />
            ) : plan ? (
              <div className="space-y-6">
                <PlanSummary plan={plan} />
                <MissingFloors
                  projectId={projectId}
                  sessionId={state.sessionId}
                  plan={plan}
                  drawingFloor={drawingFloor}
                  onGenerated={checkForPlan}
                />
                <DrawingGallery
                  drawings={plan.drawings}
                  projectName={projectName}
                  onGenerate={handleGenerate}
                  canGenerate={ready}
                />
              </div>
            ) : (
              <Intro ready={ready} answeredCount={Object.keys(state.answers).length} />
            )}
          </div>
        </div>
      </div>
      </div>

      {toastText && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 bg-[#121214] backdrop-blur-xl text-white px-5 py-3.5 rounded-full border border-[#C9923B]/60 shadow-[0_20px_40px_rgba(0,0,0,0.15)] animate-fadeIn select-none font-sans">
          <CheckCircle2 className="size-4 text-[#D4A34A]" />
          <span className="text-[13px] font-medium leading-tight">{toastText}</span>
        </div>
      )}
    </div>
  );
}

function Intro({
  ready,
  answeredCount,
}: {
  ready: boolean;
  answeredCount: number;
}) {
  return (
    <div className="animate-fadeIn space-y-5">
      <div>
        {/* Inline, not a utility class: `.dashboard-portal h1,h2,h3,h4` sets a
            dark ink colour and outranks a single Tailwind class. */}
        <h2 className="font-serif text-[26px] mb-1.5" style={{ color: "#FFFFFF" }}>
          Let&apos;s design your home
        </h2>
        <p className="text-[14px] leading-relaxed text-white/50 max-w-lg">
          Answer the questions on the left and I&apos;ll draft a plan with room
          sizes, a cost estimate, a Vastu read and architectural drawings. Type a
          question at any point — it won&apos;t lose your place.
        </p>
      </div>

      <div className="rounded-[20px] border border-[#C9923B]/45 bg-[#0E0E0F] p-5">
        <p className="text-[10.5px] font-extrabold uppercase tracking-widest text-white/40 font-mono mb-2">
          Progress
        </p>
        <p className="text-[13.5px] text-white/70">
          {answeredCount} of {PLANNER_STEPS.length} questions answered.{" "}
          {ready
            ? "Everything required is in — hit Generate whenever you're ready."
            : "Generate unlocks once the required questions are answered."}
        </p>
      </div>
    </div>
  );
}

function Notice({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="animate-fadeIn bg-[#121214] rounded-[28px] border border-[#C9923B]/45 p-8 text-center flex flex-col items-center gap-3">
      <p className="text-[15px] font-semibold text-white">{title}</p>
      <p className="text-[13.5px] text-white/50 max-w-md whitespace-pre-line">{body}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-1 h-10 px-5 rounded-full bg-[#1E1A12] border border-[#C9923B]/60 text-[#C9A24D] text-[12.5px] font-semibold flex items-center gap-2 hover:border-[#C9923B] cursor-pointer"
      >
        <RotateCcw className="size-4" />
        {actionLabel}
      </button>
    </div>
  );
}

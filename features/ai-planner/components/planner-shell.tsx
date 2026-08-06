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
    <div className="flex flex-col h-full bg-[#FCFAF6] font-sans overflow-hidden rounded-[32px]">
      {/* --- TOP BAR --- */}
      <div className="h-20 shrink-0 border-b border-[#ECE6DD] bg-white/50 backdrop-blur-xl flex items-center justify-between gap-4 px-6 lg:px-8 z-40">
        <div className="min-w-0">
          <h1 className="font-serif text-[21px] text-[#111827] leading-none tracking-tight">
            AI Studio
          </h1>
          {projectName && (
            <p className="text-[11.5px] font-medium text-[#6B7280] mt-1 uppercase tracking-widest truncate">
              Project <span className="text-[#D4A34A]">{projectName}</span>
            </p>
          )}
        </div>

        <ProgressRail
          answers={state.answers}
          activeStepId={step?.id}
          onEdit={edit}
        />

        <div className="flex shrink-0 items-center gap-2">
          {canClear && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear answers and plan, then start a new interview"
              className="h-10 px-4 rounded-full text-xs font-medium tracking-wide flex items-center gap-2 border border-[#E5E0D8] bg-white text-[#4B5563] hover:bg-[#FAF8F5] hover:text-[#111827] transition-colors"
            >
              <RotateCcw className="size-3.5" />
              Start over
            </button>
          )}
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
              "h-10 px-5 rounded-full text-xs font-medium tracking-wide flex items-center gap-2 transition-colors shadow-[0_4px_15px_rgba(0,0,0,0.12)]",
              isGenerating || !ready
                ? "bg-zinc-200 text-zinc-400 cursor-not-allowed shadow-none"
                : "bg-[#111827] text-white hover:bg-black"
            )}
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="size-4 text-[#D4A34A]" />
                {plan ? "Regenerate" : "Generate"}
              </>
            )}
          </button>
        </div>
      </div>

      {/* --- WORKSPACE --- */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Chat: full width on mobile, a fixed rail on desktop. */}
        <div className="w-full lg:w-[420px] shrink-0 lg:border-r border-b lg:border-b-0 border-[#ECE6DD] bg-white/40 backdrop-blur-md flex flex-col max-h-[60vh] lg:max-h-none">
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

          <Composer
            disabled={isGenerating}
            placeholder={
              isGenerating ? "Generating your plan…" : "Ask anything about your build…"
            }
            onSend={sendMessage}
          />
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto bg-[#F8F9FA] p-5 sm:p-8">
          <div className="max-w-4xl mx-auto">
            {isRestoring && !plan ? (
              <div className="flex h-[40vh] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="size-6 animate-spin text-[#2B123C]" />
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

      {toastText && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 bg-[#111111]/90 backdrop-blur-xl text-white px-5 py-3.5 rounded-full border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.15)] animate-fadeIn select-none font-sans">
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
        <h2 className="font-serif text-[26px] text-[#111827] mb-1.5">
          Let&apos;s design your home
        </h2>
        <p className="text-[14px] leading-relaxed text-zinc-500 max-w-lg">
          Answer the questions on the left and I&apos;ll draft a plan with room
          sizes, a cost estimate, a Vastu read and architectural drawings. Type a
          question at any point — it won&apos;t lose your place.
        </p>
      </div>

      <div className="rounded-[20px] border border-[#ECE6DD] bg-white p-5">
        <p className="text-[10.5px] font-extrabold uppercase tracking-widest text-zinc-400 font-mono mb-2">
          Progress
        </p>
        <p className="text-[13.5px] text-[#374151]">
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
    <div className="animate-fadeIn bg-white rounded-[28px] border border-[#ECE6DD] shadow-sm p-8 text-center flex flex-col items-center gap-3">
      <p className="text-[15px] font-semibold text-[#111827]">{title}</p>
      <p className="text-[13.5px] text-zinc-500 max-w-md whitespace-pre-line">{body}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-1 h-10 px-5 rounded-full bg-[#2B0A45] text-white text-[12.5px] font-semibold flex items-center gap-2"
      >
        <RotateCcw className="size-4" />
        {actionLabel}
      </button>
    </div>
  );
}

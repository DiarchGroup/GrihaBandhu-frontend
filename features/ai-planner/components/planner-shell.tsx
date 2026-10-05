"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Home, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { isDemoProject } from "@/lib/demo";
import { cn } from "@/lib/utils";
import { usePlanner } from "../hooks/use-planner";

import { DrawingGallery } from "./drawing-gallery";
import MissingFloors from "./missing-floors";
import { GenerateProgress } from "./generate-progress";
import { PlanSummary } from "./plan-summary";
import { ProgressRail } from "./progress-rail";
import { QuickReplies } from "./quick-replies";
import { ProjectBrief } from "./project-brief";
import { FIELD_LABELS, PLANNER_STEPS } from "../lib/planner-steps";
import { PageHeaderMeta } from "@/components/ui/page-header";
import { PERMISSIONS } from "@/lib/permissions";
import { EstimateGenerator } from "@/features/boq-estimator/components/estimate-generator";

export function PlannerShell() {
  const { projectId, can } = useProjectAccess();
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
  const projectLocation =
    project && !isForbidden(project)
      ? (project.project?.location ?? project.project?.site_location ?? project.location ?? "")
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

  const [isDownloading, setIsDownloading] = useState(false);
  const isDemo = isDemoProject(projectId);
  const [demoRegenerateCount, setDemoRegenerateCount] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    try {
      const val = sessionStorage.getItem(`gb_demo_regenerate_count_${projectId || "demo"}`);
      return val ? parseInt(val, 10) : 0;
    } catch {
      return 0;
    }
  });

  const [showQuotaPopup, setShowQuotaPopup] = useState(false);
  const quotaTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerQuotaPopup = useCallback(() => {
    if (quotaTimerRef.current) {
      clearTimeout(quotaTimerRef.current);
    }
    setShowQuotaPopup(true);
    quotaTimerRef.current = setTimeout(() => {
      setShowQuotaPopup(false);
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (quotaTimerRef.current) clearTimeout(quotaTimerRef.current);
    };
  }, []);

  const [isRegeneratingInProgress, setIsRegeneratingInProgress] = useState(false);
  const [isRegeneratingMode, setIsRegeneratingMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(`gb_is_regenerating_${projectId || "demo"}`) === "true";
    } catch {
      return false;
    }
  });

  const isAiWorking = isGenerating || Boolean(drawingFloor) || isRegeneratingInProgress;
  const isRegenerateDisabled = isDemo && demoRegenerateCount >= 1;

  const handleRegenerateClick = () => {
    if (isAiWorking) return;

    if (isRegenerateDisabled) {
      triggerQuotaPopup();
      return;
    }

    // Set regenerate mode flag so subsequent generation counts as regeneration
    setIsRegeneratingMode(true);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(`gb_is_regenerating_${projectId || "demo"}`, "true");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {}
    }

    // Redirect back to the questionnaire flow starting from Step 1
    clear();
    setDismissedPlanNav(false);
    if (typeof window !== "undefined") {
      try {
        const pid = projectId || "demo";
        localStorage.removeItem(`gb_plan_nav_dismissed_${pid}`);
        sessionStorage.removeItem(`gb_plan_nav_dismissed_${pid}`);
        localStorage.removeItem(`gb_demo_plan_nav_dismissed_${pid}`);
        sessionStorage.removeItem(`gb_demo_plan_nav_dismissed_${pid}`);
      } catch {}
    }
  };

  async function handleGenerate() {
    if (isAiWorking) return;

    if (!ready) {
      showToast(`Still need: ${missing.map((f) => FIELD_LABELS[f]).join(", ")}.`);
      return;
    }

    const isRegenerating = isRegeneratingMode || Boolean(plan);
    try {
      if (isRegenerating) {
        setIsRegeneratingInProgress(true);
      }
      // Ensure popup will display when plan is ready
      setDismissedPlanNav(false);
      if (typeof window !== "undefined") {
        try {
          const pid = projectId || "demo";
          localStorage.removeItem(`gb_plan_nav_dismissed_${pid}`);
          sessionStorage.removeItem(`gb_plan_nav_dismissed_${pid}`);
          localStorage.removeItem(`gb_demo_plan_nav_dismissed_${pid}`);
          sessionStorage.removeItem(`gb_demo_plan_nav_dismissed_${pid}`);
        } catch {}
      }

      await generate();

      // Ensure popup is active once plan generation completes
      setDismissedPlanNav(false);

      if (isRegenerating && isDemo) {
        setDemoRegenerateCount((prev) => {
          const next = prev + 1;
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(`gb_demo_regenerate_count_${projectId || "demo"}`, String(next));
              sessionStorage.removeItem(`gb_is_regenerating_${projectId || "demo"}`);
            } catch {}
          }
          return next;
        });
        showToast("Plan regenerated.");
      }
      setIsRegeneratingMode(false);
    } finally {
      setIsRegeneratingInProgress(false);
    }
  }

  const [dismissedPlanNav, setDismissedPlanNav] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const pid = projectId || "demo";
      return (
        localStorage.getItem(`gb_plan_nav_dismissed_${pid}`) === "true" ||
        sessionStorage.getItem(`gb_plan_nav_dismissed_${pid}`) === "true" ||
        sessionStorage.getItem(`gb_demo_plan_nav_dismissed_${pid}`) === "true"
      );
    } catch {
      return false;
    }
  });

  const handleDismissPlanNav = () => {
    setDismissedPlanNav(true);
    if (typeof window !== "undefined") {
      try {
        const pid = projectId || "demo";
        localStorage.setItem(`gb_plan_nav_dismissed_${pid}`, "true");
        sessionStorage.setItem(`gb_plan_nav_dismissed_${pid}`, "true");
        sessionStorage.setItem(`gb_demo_plan_nav_dismissed_${pid}`, "true");
      } catch {}
    }
  };

  function handleClear() {
    clear();
    setDismissedPlanNav(false);
    setDemoRegenerateCount(0);
    setIsRegeneratingMode(false);
    setShowQuotaPopup(false);
    if (quotaTimerRef.current) {
      clearTimeout(quotaTimerRef.current);
    }
    if (typeof window !== "undefined") {
      try {
        const pid = projectId || "demo";
        localStorage.removeItem(`gb_plan_nav_dismissed_${pid}`);
        sessionStorage.removeItem(`gb_plan_nav_dismissed_${pid}`);
        sessionStorage.removeItem(`gb_demo_plan_nav_dismissed_${pid}`);
        sessionStorage.removeItem(`gb_demo_regenerate_count_${pid}`);
        sessionStorage.removeItem(`gb_is_regenerating_${pid}`);
      } catch {}
    }
    showToast("Planner cleared — answer the questions to generate a new plan.");
  }

  async function handleDownload() {
    if (!plan || isDemo) return;
    try {
      setIsDownloading(true);
      const { generatePlannerPDF } = await import("@/lib/client/planner-pdf-generator");
      await generatePlannerPDF(projectName || "Untitled Project", plan, state.answers);
      showToast("Report downloaded successfully.");
    } catch (err) {
      console.error("PDF generation failed:", err);
      showToast("Failed to generate PDF report.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="flex flex-col h-full bg-black font-sans">
      {/* --- HERO --- */}
      <div className="shrink-0 border-b border-[#C9A24D]/10 px-6 md:px-8 h-[76px] flex items-center justify-between gap-6">
        <h1 className="font-bold tracking-tight font-[Canela,serif] text-[22px] sm:text-[26px] text-[#C9A24D]">
          AI STUDIO
        </h1>
        <div className="flex flex-col items-end">
          <span className="text-white text-[14px] font-semibold capitalize">{projectName || "Untitled Project"}</span>
          <span className="text-white/40 text-[11px] font-mono tracking-widest uppercase">AI Home Planner</span>
        </div>
      </div>

      {/* --- WORKSPACE --- */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Main Planner Workspace */}
        <div className="flex-1 overflow-y-auto bg-[#070708] p-5 sm:p-8 relative pb-32">
          
          {/* Subtle architectural background texture */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.015] bg-[linear-gradient(rgba(255,255,255,0.8)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.8)_1px,transparent_1px)] bg-[size:40px_40px] z-0" />

          <div className="relative z-10 w-full max-w-[1400px] mx-auto">
            {/* Header */}
            {!plan && !isGenerating && (
              <div className="mb-6 pt-2">
                <h2 className="font-[Canela,serif] text-[24px] sm:text-[28px] !text-white leading-tight mb-1">AI Home Planner</h2>
                <p className="text-[14px] text-white/50 font-medium">Shape your home around your needs.</p>
              </div>
            )}

            {/* Step navigation */}
            <div className="mb-10">
              <ProgressRail
                answers={state.answers}
                activeStepId={step?.id}
                onEdit={edit}
              />
            </div>

            {/* Interactive Question Area */}
            {step && !isGenerating && !plan && (
              <div className="mb-12 animate-fadeInUp">
                <QuickReplies
                  step={step}
                  answers={state.answers}
                  isEditing={state.editing !== null}
                  disabled={isGenerating}
                  onAnswer={(value, label) => answer(step.id, value, label)}
                  onSkip={() => skip(step.id)}
                  onCancelEdit={cancelEdit}
                />
              </div>
            )}

            {/* Review Before Generation Bar */}
            {ready && !plan && !isGenerating && (
              <div className="mb-12 animate-fadeIn flex justify-center">
                <button
                  onClick={handleGenerate}
                  className="bg-gradient-to-b from-[#C9A24D] to-[#9A7A38] text-black text-[15px] font-bold px-10 py-4 rounded-full flex items-center gap-3 hover:opacity-90 transition-opacity cursor-pointer shadow-[0_0_20px_rgba(201,162,77,0.3)] hover:-translate-y-1 transform"
                >
                  <Sparkles className="size-5" />
                  Generate My Plan →
                </button>
              </div>
            )}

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
              <div className="flex h-[40vh] items-center justify-center">
                <GenerateProgress onStopWaiting={stopWaiting} />
              </div>
            ) : state.phase === "aborted" || state.phase === "failed" ? (
              <Notice
                title={state.phase === "aborted" ? "Generation Stopped" : "Generation Failed"}
                body={state.error ?? "The process was interrupted. You can try again."}
                actionLabel="Try Again"
                onAction={handleGenerate}
              />
            ) : plan ? (
              <div className="space-y-6 pb-24">
                <PlanSummary plan={plan} answers={state.answers} projectId={projectId} sessionId={state.sessionId} drawingFloor={drawingFloor} onGenerated={checkForPlan}>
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
                    canGenerate={ready && !isRegenerateDisabled}
                    isDrawing={!!drawingFloor}
                    isDemo={isDemo}
                    projectId={projectId}
                  />
                </PlanSummary>
              </div>
            ) : ready ? (
              <ProjectBrief answers={state.answers} onEdit={edit} />
            ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
      
      {/* Sticky Action Bar */}
      {plan && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
          {showQuotaPopup && (
            <div className="flex items-center justify-center bg-[#17161A]/95 border border-[#C9A24D]/50 px-4 py-1.5 rounded-full text-[12px] font-medium text-[#E5C158] shadow-[0_8px_25px_rgba(0,0,0,0.8),0_0_15px_rgba(201,162,77,0.2)] backdrop-blur-md animate-fadeIn select-none pointer-events-none">
              Your quota has been completed
            </div>
          )}

          <div className="flex items-center gap-3 bg-[#121214]/90 backdrop-blur-xl border border-white/10 px-4 py-3 rounded-full shadow-[0_20px_40px_rgba(0,0,0,0.5)]">
            <button
              onClick={handleClear}
              disabled={isAiWorking}
              className={cn(
                "text-[13px] font-medium px-4 py-2 transition-colors",
                isAiWorking ? "text-white/30 cursor-not-allowed" : "text-white/70 hover:text-white cursor-pointer"
              )}
            >
              Clear Report
            </button>
            <button
              onClick={handleRegenerateClick}
              disabled={isAiWorking}
              className={cn(
                "bg-gradient-to-b from-[#C9A24D] to-[#9A7A38] text-black text-[13px] font-bold px-6 py-2 rounded-full flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(201,162,77,0.3)]",
                isAiWorking
                  ? "opacity-50 cursor-not-allowed hover:opacity-50"
                  : "hover:opacity-90 cursor-pointer"
              )}
            >
              <RotateCcw className={cn("size-4", isAiWorking && "animate-spin")} />
              Regenerate Plan
            </button>
            {can(PERMISSIONS.estimateGenerate) && (
              <EstimateGenerator
                projectId={projectId}
                sessionId={state.sessionId}
                plan={plan}
                answers={state.answers}
                projectLocation={projectLocation}
                onMessage={showToast}
              />
            )}
            <button
              onClick={handleDownload}
              disabled={isDownloading || isDemo}
              title={isDemo ? "Report download is disabled in Demo Project mode" : undefined}
              className={cn(
                "text-[13px] font-medium px-4 py-2 transition-colors flex items-center gap-2 no-print",
                isDemo
                  ? "text-white/30 cursor-not-allowed opacity-50"
                  : "text-white/70 hover:text-white cursor-pointer disabled:opacity-50"
              )}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Preparing report...
                </>
              ) : (
                "Download Report"
              )}
            </button>
          </div>
        </div>
      )}

      {toastText && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 bg-[#121214] backdrop-blur-xl text-white px-5 py-3.5 rounded-full border border-[#C9923B]/60 shadow-[0_20px_40px_rgba(0,0,0,0.15)] animate-fadeIn select-none font-sans">
          <CheckCircle2 className="size-4 text-[#D4A34A]" />
          <span className="text-[13px] font-medium leading-tight">{toastText}</span>
        </div>
      )}

      {/* Plan Generated: Next steps popup banner */}
      {plan && !dismissedPlanNav && (
        <aside
          aria-label="Project next steps"
          className="fixed top-[88px] left-1/2 -translate-x-1/2 z-[90] w-[92vw] sm:w-auto max-w-[680px] animate-fadeIn select-none pointer-events-auto !font-sans"
        >
          <div className="relative !font-sans rounded-2xl sm:rounded-full bg-[#111113]/98 backdrop-blur-2xl border border-[#E5C158] px-4 sm:px-6 py-2.5 sm:py-3 shadow-[0_20px_50px_rgba(0,0,0,0.95),0_0_30px_rgba(229,193,88,0.18)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 !font-sans">
              {/* Text */}
              <div className="flex flex-col min-w-0 flex-1 !font-sans">
                <h4 className="!font-sans text-[13px] sm:text-[14px] font-bold text-[#E5C158] tracking-tight leading-snug">
                  Plan Generated Successfully!
                </h4>
                <p className="!font-sans text-[11px] sm:text-[11.5px] text-white/70 leading-snug mt-0.5">
                  To see the design go to design page or to see the project detail go to dashboard page.
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center !font-sans">
                <Link
                  href={projectId ? `/designs?project=${encodeURIComponent(projectId)}` : "/designs"}
                  onClick={handleDismissPlanNav}
                  className="inline-flex h-7.5 sm:h-8 items-center justify-center gap-1.5 rounded-full bg-[#E5C158] hover:bg-[#F3CE65] px-3.5 text-[11.5px] sm:text-[12px] font-semibold text-[#0A0A0B] transition-all active:scale-[0.98] shadow-[0_2px_12px_rgba(229,193,88,0.35)] whitespace-nowrap !font-sans cursor-pointer"
                >
                  <span className="!font-sans">Go to Designs</span>
                  <ArrowRight className="size-3 text-[#0A0A0B]" />
                </Link>

                <Link
                  href={projectId ? `/dashboard?project=${encodeURIComponent(projectId)}` : "/dashboard"}
                  onClick={handleDismissPlanNav}
                  className="inline-flex h-7.5 sm:h-8 items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3 text-[11.5px] sm:text-[12px] font-medium text-white transition-all active:scale-[0.98] whitespace-nowrap !font-sans cursor-pointer"
                >
                  <Home className="size-3 text-[#E5C158]" />
                  <span className="!font-sans">Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={handleDismissPlanNav}
                  className="size-7 sm:size-7.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer !font-sans"
                  aria-label="Dismiss notice"
                  title="Close"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}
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

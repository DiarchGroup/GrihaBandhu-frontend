"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import {
  fetchPlannerSession,
  fetchPlannerSessions,
  postPlannerChat,
  postPlannerDrawing,
  postPlannerGenerate,
  type PlannerPlan,
} from "../lib/api";
import {
  currentStep,
  initialPlannerState,
  isGenerateReady,
  missingRequiredFields,
  plannerReducer,
  toAnswers,
  toGeneratePayload,
  toTranscript,
  type PlannerAnswers,
  type PlannerMessage,
} from "../lib/planner-machine";
import { PLANNER_STEPS, stepIndexOf, type PlannerFieldId } from "../lib/planner-steps";

let messageSeq = 0;
function nextMessageId(prefix: string): string {
  messageSeq += 1;
  return `${prefix}-${messageSeq}`;
}

type SavedPlannerSession = {
  plan: PlannerPlan;
  sessionId: string | null;
  answers: PlannerAnswers;
  transcript?: PlannerMessage[];
};

function getPlanStorageKey(projectId: string): string {
  return `gb_ai_planner_plan_${projectId || "demo"}`;
}

function loadSavedPlannerSession(projectId: string): SavedPlannerSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(getPlanStorageKey(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.plan && typeof parsed.plan === "object") {
      return parsed;
    }
  } catch {}
  return null;
}

function savePlannerSession(projectId: string, data: SavedPlannerSession): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getPlanStorageKey(projectId), JSON.stringify(data));
  } catch {}
}

function clearSavedPlannerSession(projectId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(getPlanStorageKey(projectId));
  } catch {}
}

export function usePlanner() {
  const { projectId } = useProjectAccess();
  const queryClient = useQueryClient();

  const [plan, setPlan] = useState<PlannerPlan | null>(() => {
    const saved = loadSavedPlannerSession(projectId);
    return saved?.plan ?? null;
  });

  const [state, dispatch] = useReducer(plannerReducer, undefined, () => {
    const saved = loadSavedPlannerSession(projectId);
    if (saved) {
      const answers = saved.answers || {};
      const answered = Object.keys(answers) as PlannerFieldId[];
      const resumeIndex = answered.length
        ? Math.max(...answered.map((field) => stepIndexOf(field) + 1))
        : PLANNER_STEPS.length;

      return {
        answers,
        stepIndex: Math.max(resumeIndex, PLANNER_STEPS.length),
        editing: null,
        transcript: saved.transcript || [],
        sessionId: saved.sessionId || null,
        phase: "done" as const,
        error: null,
      };
    }
    return initialPlannerState();
  });

  // Which floor is being drawn right now, for the progress copy. null when idle.
  const [drawingFloor, setDrawingFloor] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(Boolean(loadSavedPlannerSession(projectId)));

  // Restore-on-reload: newest session, then its detail. There is no
  // "latest session" endpoint, so this is two hops by necessity.
  const sessionsQuery = useQuery({
    queryKey: ["ai-planner", "sessions", projectId],
    queryFn: () => fetchPlannerSessions(projectId),
    enabled: !!projectId,
    retry: false,
  });

  const latestPlanned = useMemo(
    () => sessionsQuery.data?.find((session) => session.hasPlan) ?? null,
    [sessionsQuery.data]
  );

  const detailQuery = useQuery({
    queryKey: ["ai-planner", "session", projectId, latestPlanned?.id],
    queryFn: () => fetchPlannerSession(projectId, latestPlanned!.id),
    enabled: !!projectId && !!latestPlanned?.id,
    retry: false,
  });

  // Hydrate once, and never over the top of live work.
  useEffect(() => {
    if (hydratedRef.current && plan) return;
    const detail = detailQuery.data;
    if (!detail || !detail.plan) return;

    hydratedRef.current = true;
    const answers = toAnswers(detail.preferences);
    const transcript = toTranscript(detail.messages);
    dispatch({
      type: "hydrate",
      sessionId: detail.sessionId,
      transcript,
      answers,
    });
    setPlan(detail.plan);
    savePlannerSession(projectId, {
      plan: detail.plan,
      sessionId: detail.sessionId,
      answers,
      transcript,
    });
  }, [detailQuery.data, plan, projectId]);

  const chatMutation = useMutation({
    mutationFn: (message: string) =>
      postPlannerChat(
        projectId,
        state.sessionId ? { sessionId: state.sessionId, message } : { message }
      ),
  });

  const generateMutation = useMutation({
    mutationFn: (signal: AbortSignal) =>
      postPlannerGenerate(projectId, toGeneratePayload(state), signal),
  });

  // Free text goes to /chat for advice and deliberately does not advance the
  // step sequence — the reducer enforces that, not this caller.
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userId = nextMessageId("u");
      dispatch({ type: "advice/sent", id: userId, text: trimmed });

      try {
        const { sessionId, reply } = await chatMutation.mutateAsync(trimmed);
        dispatch({
          type: "advice/received",
          id: nextMessageId("b"),
          text: reply || "I didn't catch that — could you rephrase?",
          sessionId,
        });
      } catch (error) {
        dispatch({
          type: "advice/failed",
          id: nextMessageId("b"),
          message:
            error instanceof Error
              ? error.message
              : "I couldn't reach the planner just now.",
        });
      }
    },
    [chatMutation]
  );

  const answer = useCallback(
    (field: PlannerFieldId, value: string | string[] | number, label: string) => {
      dispatch({ type: "answer", field, value, label });
    },
    []
  );

  const skip = useCallback((field: PlannerFieldId) => {
    dispatch({ type: "skip", field });
  }, []);

  const edit = useCallback((field: PlannerFieldId) => {
    dispatch({ type: "edit", field });
  }, []);

  const cancelEdit = useCallback(() => dispatch({ type: "edit/cancel" }), []);

  // Draws the plan's floors ONE AT A TIME, appending each to the plan as it
  // lands. Deliberately sequential rather than concurrent: rendering floors in
  // parallel is what provoked transient upstream failures (a bodyless 520, a
  // socket closing mid-body) that silently cost a floor, and each request is
  // short enough on its own that no request ceiling is in play.
  //
  // A floor that fails is left alone — it stays listed in plan.floors with no
  // drawing, which is exactly what the MissingFloors banner offers to redraw. One
  // bad floor must not abandon the ones after it.
  const drawFloorsSequentially = useCallback(
    async (sessionId: string, floors: string[], signal: AbortSignal) => {
      for (const floor of floors) {
        if (signal.aborted) return;
        setDrawingFloor(floor);
        try {
          const drawing = await postPlannerDrawing(
            projectId,
            { sessionId, floor, drawingType: "floor-plan" },
            signal
          );
          if (!drawing) continue;
          setPlan((current) => {
            if (!current) return current;
            const updatedPlan = { ...current, drawings: [...current.drawings, drawing] };
            savePlannerSession(projectId, {
              plan: updatedPlan,
              sessionId,
              answers: state.answers,
              transcript: state.transcript,
            });
            return updatedPlan;
          });
        } catch {
          // Swallowed on purpose: the banner is the report, and the next floor
          // still deserves its turn.
        }
      }
      setDrawingFloor(null);
    },
    [projectId, state.answers, state.transcript]
  );

  const generate = useCallback(async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    dispatch({ type: "generate/started" });

    try {
      const result = await generateMutation.mutateAsync(controller.signal);
      setPlan(result.plan);
      dispatch({ type: "generate/succeeded", sessionId: result.sessionId });
      savePlannerSession(projectId, {
        plan: result.plan,
        sessionId: result.sessionId,
        answers: state.answers,
        transcript: state.transcript,
      });

      // Only the list is invalidated. Seeding the detail cache from this
      // response would plant a record with no transcript and no preferences,
      // which a later hydrate could read back over the live interview.
      queryClient.invalidateQueries({
        queryKey: ["ai-planner", "sessions", projectId],
      });

      // generate returns the written plan with no drawings; the images follow.
      if (result.sessionId) {
        await drawFloorsSequentially(
          result.sessionId,
          result.plan.floors,
          controller.signal
        );
      }
    } catch (error) {
      // An abort or timeout is not proof of failure: the plan is persisted
      // server-side, so the work may have completed after we stopped waiting.
      if (controller.signal.aborted || isTimeout(error)) {
        dispatch({ type: "generate/aborted" });
        return;
      }
      dispatch({
        type: "generate/failed",
        message:
          error instanceof Error ? error.message : "Unable to generate the plan.",
      });
    } finally {
      abortRef.current = null;
      setDrawingFloor(null);
    }
  }, [drawFloorsSequentially, generateMutation, projectId, queryClient, state.answers, state.transcript]);

  const stopWaiting = useCallback(() => abortRef.current?.abort(), []);

  // After an abort, look for a plan the backend may have finished anyway.
  const checkForPlan = useCallback(async () => {
    hydratedRef.current = false;
    await queryClient.invalidateQueries({
      queryKey: ["ai-planner", "sessions", projectId],
    });
    await queryClient.invalidateQueries({
      queryKey: ["ai-planner", "session", projectId],
    });
  }, [projectId, queryClient]);

  // Start a blank interview without deleting past sessions on the server. The
  // next generate/chat omits sessionId so the backend mints a new thread;
  // hydratedRef stays true so restore-on-load does not re-seed the old plan
  // over this sitting.
  const clear = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    hydratedRef.current = true;
    setPlan(null);
    clearSavedPlannerSession(projectId);
    dispatch({ type: "reset" });
    queryClient.removeQueries({
      queryKey: ["ai-planner", "session", projectId],
    });
  }, [projectId, queryClient]);

  return {
    state,
    plan,
    drawingFloor,
    step: currentStep(state),
    ready: isGenerateReady(state),
    missing: missingRequiredFields(state),
    isRestoring: (sessionsQuery.isLoading || detailQuery.isLoading) && !plan,
    isReplying: chatMutation.isPending,
    answer,
    skip,
    edit,
    cancelEdit,
    sendMessage,
    generate,
    stopWaiting,
    checkForPlan,
    clear,
  };
}

function isTimeout(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}


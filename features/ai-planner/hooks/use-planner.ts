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
} from "../lib/planner-machine";
import type { PlannerFieldId } from "../lib/planner-steps";

let messageSeq = 0;
function nextMessageId(prefix: string): string {
  messageSeq += 1;
  return `${prefix}-${messageSeq}`;
}

export function usePlanner() {
  const { projectId } = useProjectAccess();
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(plannerReducer, undefined, initialPlannerState);
  const [plan, setPlan] = useState<PlannerPlan | null>(null);
  // Which floor is being drawn right now, for the progress copy. null when idle.
  const [drawingFloor, setDrawingFloor] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(false);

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
    if (hydratedRef.current) return;
    const detail = detailQuery.data;
    if (!detail) return;

    hydratedRef.current = true;
    dispatch({
      type: "hydrate",
      sessionId: detail.sessionId,
      transcript: toTranscript(detail.messages),
      answers: toAnswers(detail.preferences),
    });
    setPlan(detail.plan);
  }, [detailQuery.data]);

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
          setPlan((current) =>
            current
              ? { ...current, drawings: [...current.drawings, drawing] }
              : current
          );
        } catch {
          // Swallowed on purpose: the banner is the report, and the next floor
          // still deserves its turn.
        }
      }
      setDrawingFloor(null);
    },
    [projectId]
  );

  const generate = useCallback(async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    dispatch({ type: "generate/started" });

    try {
      const result = await generateMutation.mutateAsync(controller.signal);
      setPlan(result.plan);
      dispatch({ type: "generate/succeeded", sessionId: result.sessionId });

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
  }, [drawFloorsSequentially, generateMutation, projectId, queryClient]);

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
    isRestoring: sessionsQuery.isLoading || detailQuery.isLoading,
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

"use client";

import { refreshPlannerNotifications } from "../lib/job-notifications";

import {
  clearPlannerPending,
  fetchPlannerJobs,
  fetchPlannerJob,
  waitForPlannerJob,
} from "../lib/jobs";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import {
  fetchPlannerSession,
  fetchPlannerSessions,
  postPlannerChat,
  postPlannerGenerate,
  type FloorSpec,
  type GeneratePayload,
  type PlannerPlan,
} from "../lib/api";
import {
  currentStep,
  initialPlannerState,
  isGenerateReady,
  missingRequiredFields,
  plannerReducer,
  reviseAnswers,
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
  const [state, dispatch] = useReducer(
    plannerReducer,
    undefined,
    initialPlannerState,
  );
  const [plan, setPlan] = useState<PlannerPlan | null>(null);
  // Which floor is being drawn right now, for the progress copy. null when idle.
  const [drawingFloor, setDrawingFloor] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(false);
  const epochRef = useRef(0);
  const runningRef = useRef(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  useEffect(
    () => () => {
      epochRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  const jobsQuery = useQuery({
    queryKey: ["ai-planner", "jobs", projectId],
    queryFn: () => fetchPlannerJobs(projectId),
    enabled: !!projectId,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.some((job) =>
        ["QUEUED", "RUNNING"].includes(job.status),
      )
        ? 2000
        : false,
  });
  const activeJob = jobsQuery.data?.find((job) =>
    ["QUEUED", "RUNNING", "UNCERTAIN"].includes(job.status),
  );

  useEffect(() => {
    if (!activeJob || hydratedRef.current) return;
    hydratedRef.current = true;
    const epoch = epochRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    dispatch({
      type: "hydrate",
      sessionId: activeJob.sessionId,
      transcript: [],
      answers: toAnswers(activeJob.preferences),
    });
    dispatch({ type: "job/accepted", sessionId: activeJob.sessionId });
    void (async () => {
      try {
        const latest = await fetchPlannerJob(projectId, activeJob.id);
        await waitForPlannerJob(projectId, latest, controller.signal);
        const detail = await fetchPlannerSession(
          projectId,
          activeJob.sessionId,
        );
        if (epoch !== epochRef.current || controller.signal.aborted) return;
        dispatch({
          type: "hydrate",
          sessionId: detail.sessionId,
          transcript: toTranscript(detail.messages),
          answers: toAnswers(detail.preferences),
        });
        setPlan(detail.plan);
        refreshPlannerNotifications(queryClient);
      } catch (error) {
        if (epoch !== epochRef.current) return;
        dispatch({ type: "generate/aborted" });
        if (!controller.signal.aborted)
          setRecoveryError(
            error instanceof Error
              ? error.message
              : "Couldn't resume planner work.",
          );
      } finally {
        if (epoch === epochRef.current) abortRef.current = null;
      }
    })();
  }, [activeJob?.id, projectId]);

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
    [sessionsQuery.data],
  );

  const detailQuery = useQuery({
    queryKey: ["ai-planner", "session", projectId, latestPlanned?.id],
    queryFn: () => fetchPlannerSession(projectId, latestPlanned!.id),
    enabled: !!projectId && !!latestPlanned?.id,
    retry: false,
  });

  // Hydrate once, and never over the top of live work.
  useEffect(() => {
    if (hydratedRef.current || jobsQuery.isPending || activeJob) return;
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
  }, [detailQuery.data, jobsQuery.isPending, activeJob?.id]);

  const chatMutation = useMutation({
    mutationFn: (message: string) =>
      postPlannerChat(
        projectId,
        state.sessionId ? { sessionId: state.sessionId, message } : { message },
      ),
  });

  const generateMutation = useMutation({
    mutationFn: (input: { payload: GeneratePayload; signal: AbortSignal }) =>
      postPlannerGenerate(projectId, input.payload, input.signal, (job) => {
        if (!input.signal.aborted) {
          dispatch({ type: "job/accepted", sessionId: job.sessionId });
          void queryClient.invalidateQueries({
            queryKey: ["ai-planner", "jobs", projectId],
          });
        }
      }),
  });

  // Free text goes to /chat for advice and deliberately does not advance the
  // step sequence — the reducer enforces that, not this caller.
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      hydratedRef.current = true;
      const epoch = epochRef.current;
      const userId = nextMessageId("u");
      dispatch({ type: "advice/sent", id: userId, text: trimmed });

      try {
        const { sessionId, reply } = await chatMutation.mutateAsync(trimmed);
        if (epoch !== epochRef.current) return;
        dispatch({
          type: "advice/received",
          id: nextMessageId("b"),
          text: reply || "I didn't catch that - could you rephrase?",
          sessionId,
        });
      } catch (error) {
        if (epoch !== epochRef.current) return;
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
    [chatMutation],
  );

  const answer = useCallback(
    (
      field: PlannerFieldId,
      value: string | string[] | number,
      label: string,
    ) => {
      hydratedRef.current = true;
      dispatch({ type: "answer", field, value, label });
    },
    [],
  );

  const skip = useCallback((field: PlannerFieldId) => {
    hydratedRef.current = true;
    dispatch({ type: "skip", field });
  }, []);

  const edit = useCallback((field: PlannerFieldId) => {
    hydratedRef.current = true;
    dispatch({ type: "edit", field });
  }, []);

  const cancelEdit = useCallback(() => dispatch({ type: "edit/cancel" }), []);

  // `redraw` narrows the run to a floor-wise revision: the written plan is
  // still regenerated (it is one fast text call), but only the named floors
  // lose their drawings and get redrawn — at about a minute a floor, redrawing
  // the ones nobody touched is the cost worth avoiding.
  const run = useCallback(
    async (payload: GeneratePayload, redraw?: string[]) => {
      if (runningRef.current) return;
      runningRef.current = true;
      hydratedRef.current = true;
      setRecoveryError(null);
      const epoch = epochRef.current;
      const controller = new AbortController();
      abortRef.current = controller;
      dispatch({ type: "generate/started" });

      const revising = redraw && plan && payload.sessionId ? redraw : null;
      if (revising) {
        payload.keepFloors = plan!.floors.filter((f) => !revising.includes(f));
      }

      try {
        const result = await generateMutation.mutateAsync({
          payload,
          signal: controller.signal,
        });
        if (epoch !== epochRef.current) return;
        setPlan(result.plan);
        dispatch({ type: "generate/succeeded", sessionId: result.sessionId });
        refreshPlannerNotifications(queryClient);

        // Only the list is invalidated. Seeding the detail cache from this
        // response would plant a record with no transcript and no preferences,
        // which a later hydrate could read back over the live interview.
        queryClient.invalidateQueries({
          queryKey: ["ai-planner", "sessions", projectId],
        });

        void queryClient.invalidateQueries({
          queryKey: ["ai-planner", "jobs", projectId],
        });
      } catch (error) {
        if (epoch !== epochRef.current) return;
        // An abort or timeout is not proof of failure: the plan is persisted
        // server-side, so the work may have completed after we stopped waiting.
        if (controller.signal.aborted || isTimeout(error)) {
          dispatch({ type: "generate/aborted" });
          return;
        }
        dispatch({
          type: "generate/failed",
          message:
            error instanceof Error
              ? error.message
              : "Unable to generate the plan.",
        });
      } finally {
        if (epoch === epochRef.current) {
          runningRef.current = false;
          abortRef.current = null;
          setDrawingFloor(null);
        }
      }
    },
    [generateMutation, plan, projectId, queryClient],
  );

  const generate = useCallback(
    () => run(toGeneratePayload(state)),
    [run, state],
  );

  // Applies edited per-floor rooms and redraws just the floors that changed.
  const reviseFloors = useCallback(
    (floorSpecs: FloorSpec[], changed: string[]) => {
      dispatch({ type: "floors/revised", floorSpecs });
      // The dispatch has not landed in `state` yet, so build from the same
      // pure function the reducer uses.
      return run(
        toGeneratePayload({
          ...state,
          answers: reviseAnswers(state.answers, floorSpecs),
        }),
        changed,
      );
    },
    [run, state],
  );

  const stopWaiting = useCallback(() => abortRef.current?.abort(), []);

  // After an abort, look for a plan the backend may have finished anyway.
  const checkForPlan = useCallback(async () => {
    const epoch = epochRef.current;
    setIsChecking(true);
    setRecoveryError(null);
    try {
      const jobs = await queryClient.fetchQuery({
        queryKey: ["ai-planner", "jobs", projectId],
        queryFn: () => fetchPlannerJobs(projectId),
        staleTime: 0,
      });
      const candidate = state.sessionId
        ? jobs.find((job) => job.sessionId === state.sessionId)
        : jobs[0];
      if (candidate) {
        const job = await fetchPlannerJob(projectId, candidate.id);
        if (["QUEUED", "RUNNING"].includes(job.status))
          throw new Error(
            "Your planner job is still in progress. Check again shortly; no new job was started.",
          );
        if (job.status === "UNCERTAIN")
          throw new Error(
            "The provider outcome is uncertain. Review saved work or close this job in Recent planner jobs before starting another run.",
          );
      }
      const sessions = await queryClient.fetchQuery({
        queryKey: ["ai-planner", "sessions", projectId],
        queryFn: () => fetchPlannerSessions(projectId),
        staleTime: 0,
      });
      const session = state.sessionId
        ? sessions.find((item) => item.id === state.sessionId && item.hasPlan)
        : sessions.find((item) => item.hasPlan);
      if (!session)
        throw new Error("No saved plan is available yet. Check again shortly.");
      const detail = await queryClient.fetchQuery({
        queryKey: ["ai-planner", "session", projectId, session.id],
        queryFn: () => fetchPlannerSession(projectId, session.id),
        staleTime: 0,
      });
      if (epoch !== epochRef.current) return;
      if (!detail.plan)
        throw new Error(
          "The saved plan is not ready yet. Check again shortly.",
        );
      hydratedRef.current = true;
      dispatch({
        type: "hydrate",
        sessionId: detail.sessionId,
        transcript: toTranscript(detail.messages),
        answers: toAnswers(detail.preferences),
      });
      setPlan(detail.plan);
      refreshPlannerNotifications(queryClient);
    } catch (error) {
      if (epoch === epochRef.current)
        setRecoveryError(
          error instanceof Error
            ? error.message
            : "Couldn't check for the saved plan.",
        );
    } finally {
      if (epoch === epochRef.current) setIsChecking(false);
    }
  }, [projectId, queryClient, state.sessionId]);

  // Start a blank interview without deleting past sessions on the server. The
  // next generate/chat omits sessionId so the backend mints a new thread;
  // hydratedRef stays true so restore-on-load does not re-seed the old plan
  // over this sitting.
  const clear = useCallback(() => {
    epochRef.current += 1;
    clearPlannerPending(projectId);
    runningRef.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    hydratedRef.current = true;
    setDrawingFloor(null);
    setRecoveryError(null);
    setIsChecking(false);
    setPlan(null);
    dispatch({ type: "reset" });
    queryClient.removeQueries({
      queryKey: ["ai-planner", "session", projectId],
    });
  }, [projectId, queryClient]);

  const restorePreferences = useCallback(
    (preferences: unknown) => {
      clear();
      dispatch({
        type: "hydrate",
        sessionId: null,
        transcript: [],
        answers: toAnswers(preferences),
      });
    },
    [clear],
  );

  return {
    state,
    plan,
    drawingFloor,
    step: currentStep(state),
    ready: isGenerateReady(state),
    missing: missingRequiredFields(state),
    isRestoring:
      jobsQuery.isLoading || sessionsQuery.isLoading || detailQuery.isLoading,
    restoreError:
      recoveryError ??
      (jobsQuery.error ?? sessionsQuery.error ?? detailQuery.error)?.message ??
      null,
    isChecking,
    isReplying: chatMutation.isPending,
    answer,
    skip,
    edit,
    cancelEdit,
    sendMessage,
    generate,
    reviseFloors,
    stopWaiting,
    checkForPlan,
    clear,
    restorePreferences,
  };
}

function isTimeout(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" ||
      error.name === "AbortError" ||
      error.name === "PlannerJobUncertain")
  );
}

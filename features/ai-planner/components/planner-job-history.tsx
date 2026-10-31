"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { plannerJobSummary } from "../lib/job-summary";
import { closePlannerJob, fetchPlannerJobs } from "../lib/jobs";
export default function PlannerJobHistory({
  onRestore,
  disabled,
}: {
  onRestore: (preferences: unknown) => void;
  disabled: boolean;
}) {
  const { projectId } = useProjectAccess();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["ai-planner", "jobs", projectId],
    queryFn: () => fetchPlannerJobs(projectId),
    retry: false,
  });
  const close = useMutation({
    mutationFn: (id: string) => closePlannerJob(projectId, id),
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["ai-planner", "jobs", projectId],
      });
    },
  });
  const summary = plannerJobSummary(query.data ?? []);
  return (
    <details className="mb-5 rounded-xl border border-white/15 p-3 text-sm text-white/75">
      <summary className="cursor-pointer">Recent planner jobs</summary>
      <div className="mt-3 space-y-3">
        <p>
          Queued jobs survive reloads. Stopping your wait does not cancel
          provider work. Uncertain work is never retried automatically. Close
          uncertain work before restoring its preferences; starting generation
          again is an explicit new provider request.
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="underline"
        >
          Refresh jobs
        </button>
        {query.data && (
          <p aria-label="Planner job summary">
            Queued: {summary.queued} · Running: {summary.running} · Uncertain:{" "}
            {summary.uncertain} · Recent failed: {summary.recentFailed}
            {summary.oldestQueuedMinutes !== null &&
              ` · Oldest queued: ${summary.oldestQueuedMinutes < 1 ? "less than a minute" : `${summary.oldestQueuedMinutes} minutes`}`}
          </p>
        )}
        {query.isPending ? (
          <p role="status">Loading planner jobs…</p>
        ) : query.isError ? (
          <p role="alert">{query.error.message}</p>
        ) : !query.data?.length ? (
          <p>No planner jobs have been submitted.</p>
        ) : (
          query.data.map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3"
            >
              <span>
                {job.kind === "GENERATE" ? "Home plan" : "Drawing"} ·{" "}
                {job.status.toLowerCase()} ·{" "}
                {new Date(job.createdAt).toLocaleString()}
              </span>
              {job.kind === "GENERATE" &&
                ["FAILED", "CANCELLED"].includes(job.status) && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRestore(job.preferences)}
                    className="underline"
                  >
                    Restore preferences
                  </button>
                )}
              {["QUEUED", "UNCERTAIN"].includes(job.status) && (
                <button
                  type="button"
                  disabled={close.isPending}
                  onClick={() => close.mutate(job.id)}
                  className="underline"
                >
                  Close {job.status.toLowerCase()} job
                </button>
              )}
            </div>
          ))
        )}
        {close.isError && <p role="alert">{close.error.message}</p>}
      </div>
    </details>
  );
}

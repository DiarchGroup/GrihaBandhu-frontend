"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { useAccountSubject } from "@/features/account/account-scope";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";
const schema = z.object({
  checkedAt: z.string(),
  scope: z.enum(["platform", "organization"]),
  planner: z.object({
    workerEnabled: z.boolean(),
    queued: z.number().int().nonnegative(),
    running: z.number().int().nonnegative(),
    uncertain: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
    oldestQueuedAgeMs: z.number().nonnegative().nullable(),
  }),
  configuration: z.object({
    ai: z.enum(["configured_unverified", "unconfigured"]),
    storage: z.enum(["shared_adapter_configured_unverified", "local_instance"]),
    emailSmsDelivery: z.literal("unconfigured"),
    onlineCheckout: z.literal("unconfigured"),
    cameraStreaming: z.literal("unconfigured"),
    contractorDispatch: z.literal("workflow_required"),
    fullAccountDeletion: z.literal("retention_required"),
  }),
  note: z.string(),
});
export default function OperationsReadiness() {
  const subject = useAccountSubject();
  const query = useQuery({
    queryKey: ["operations-readiness", subject],
    enabled: !!subject,
    queryFn: async () => {
      const response = await fetchWithSessionRetry(
        "/api/v1/operations/readiness",
        { credentials: "include", cache: "no-store" },
      );
      if (response.status === 403) return null;
      if (!response.ok)
        throw new Error(
          `Could not load operational readiness (${response.status}).`,
        );
      const data = schema.safeParse(await response.json());
      if (!data.success)
        throw new Error("Operational readiness response was incomplete.");
      return data.data;
    },
    retry: false,
  });
  if (!subject)
    return (
      <p className="workspace-state">Sign in to load operational readiness.</p>
    );
  if (query.isPending)
    return (
      <p role="status" className="workspace-state">
        Loading operational readiness…
      </p>
    );
  if (query.isError)
    return (
      <div role="alert" className="workspace-state">
        <p>{query.error.message}</p>
        <Button
          dark
          variant="secondary"
          className="underline"
          onClick={() => void query.refetch()}
        >
          Retry readiness
        </Button>
      </div>
    );
  if (!query.data)
    return (
      <p>
        Operational readiness is available to organization and platform
        administrators.
      </p>
    );
  const data = query.data;
  const rows = [
    [
      "AI generation",
      data.configuration.ai === "unconfigured"
        ? "Unconfigured"
        : "Configuration present; connectivity unverified",
    ],
    [
      "File storage",
      data.configuration.storage === "local_instance"
        ? "Local to this backend instance"
        : "Shared adapter configured; connectivity unverified",
    ],
    [
      "Email and SMS updates",
      "Unconfigured; in-app notifications remain available",
    ],
    [
      "Online checkout",
      "Unconfigured; payment records use the manual workflow",
    ],
    [
      "Camera streaming",
      "Unconfigured; camera records and site logs remain available",
    ],
    [
      "Contractor dispatch",
      "Internal roster and planning are available; credential verification and dispatch are not enabled",
    ],
    [
      "Account erasure execution",
      "Retention policy required; requests can be recorded for review",
    ],
  ];
  return (
    <section
      aria-label="Operational readiness"
      className="space-y-6 text-white feature-workspace"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          dark
          className="mb-0 min-w-0 flex-1 border-0 pb-0"
          title={<>Operational readiness</>}
        />
        <Button
          dark
          variant="secondary"
          className="underline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh readiness
        </Button>
      </div>
      <p className="text-sm text-white/65">
        {data.scope === "platform" ? "Platform" : "Your organization"} queue
        snapshot · {new Date(data.checkedAt).toLocaleString()}
      </p>
      <section className="rounded-xl border border-white/15 p-5 feature-workspace">
        <h2 className="text-lg font-semibold">Planner queue</h2>
        <p className="mt-3">
          Worker {data.planner.workerEnabled ? "enabled" : "paused"} ·{" "}
          {data.planner.queued} queued · {data.planner.running} running ·{" "}
          {data.planner.uncertain} uncertain · {data.planner.failed} failed
        </p>
        <p className="mt-2 text-sm text-white/65">
          {data.planner.oldestQueuedAgeMs === null
            ? "No queued jobs."
            : `Oldest queued request: ${Math.floor(data.planner.oldestQueuedAgeMs / 60000)} minutes.`}{" "}
          Uncertain provider work is not automatically repeated.
        </p>
      </section>
      <div className="overflow-x-auto rounded-xl border border-white/15">
        <table className="w-full text-left text-sm">
          <caption className="p-4 text-left text-lg font-semibold">
            Configuration and workflow dependencies
          </caption>
          <thead>
            <tr>
              <th scope="col" className="p-4">
                Capability
              </th>
              <th scope="col" className="p-4">
                Recorded state
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label} className="border-t border-white/10">
                <th scope="row" className="p-4 font-medium">
                  {label}
                </th>
                <td className="p-4 text-white/70">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-white/65">{data.note}</p>
    </section>
  );
}

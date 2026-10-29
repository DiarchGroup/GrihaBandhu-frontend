"use client";

import Link from "next/link";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
const amount = z.number().finite().nonnegative();
const paymentsSchema = z.object({
  scheduleTotal: amount,
  paidTotal: amount,
  milestones: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      status: z.string(),
      amount_inr: amount,
    }),
  ),
});
const boqSchema = z.object({
  subtotal: amount,
  cgst: amount,
  sgst: amount,
  igst: amount,
  gst: amount,
  grandTotal: amount,
  lines: z.array(z.unknown()),
});
const scheduleSchema = z.object({
  project: z.object({
    progressPercent: z.number().finite().min(0).max(100),
    daysOnSite: z.number().finite(),
    daysRemaining: z.number().finite(),
  }),
  milestones: z.array(
    z.object({ id: z.string(), title: z.string(), status: z.string() }),
  ),
});

async function read<T>(
  projectId: string,
  resource: string,
  schema: z.ZodType<T>,
) {
  const raw = await fetchProjectResource<unknown>(projectId, resource);
  if (isForbidden(raw)) return raw;
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    throw new Error("The server returned incomplete recorded data.");
  return parsed.data;
}

export default function ProjectAnalytics() {
  const { projectId, can } = useProjectAccess();
  return (
    <section
      aria-label="Project analytics"
      className="space-y-6 p-2 text-white sm:p-5"
    >
      <h1 className="text-2xl font-semibold">Project analytics</h1>
      <p className="max-w-3xl text-sm text-white/65">
        Recorded schedule, payment and BOQ figures for this project. Refresh to
        fetch the latest records. Payment amounts reflect manual confirmations;
        BOQs are estimates, not actual expenses or bank balances.
      </p>
      <div className="grid gap-5 lg:grid-cols-2">
        {can(PERMISSIONS.dashboardView) && (
          <ScheduleAnalysis
            key={`schedule-${projectId}`}
            projectId={projectId}
          />
        )}
        {can(PERMISSIONS.paymentView) && (
          <PaymentAnalysis
            key={`payments-${projectId}`}
            projectId={projectId}
          />
        )}
        {can(PERMISSIONS.boqView) && (
          <BoqAnalysis key={`boq-${projectId}`} projectId={projectId} />
        )}
      </div>
      <p className="text-sm text-white/60">
        Market feeds, profitability, price locks and balance synchronization are
        unavailable.
      </p>
    </section>
  );
}

function PaymentAnalysis({ projectId }: { projectId: string }) {
  const query = useQuery({
    queryKey: ["analytics-payments", projectId],
    queryFn: () => read(projectId, "payments", paymentsSchema),
    retry: false,
  });
  const data = query.data;
  if (isForbidden(data)) return null;
  return (
    <AnalysisCard
      title="Recorded payments"
      loading={query.isPending}
      error={query.error?.message}
      fetching={query.isFetching}
      onRefresh={() => void query.refetch()}
    >
      {data && (
        <>
          <Figures
            values={[
              ["Scheduled total", currency(data.scheduleTotal)],
              ["Recorded paid", currency(data.paidTotal)],
              [
                "Scheduled balance",
                currency(Math.max(0, data.scheduleTotal - data.paidTotal)),
              ],
              [
                "Due now",
                currency(
                  data.milestones
                    .filter((m) => m.status === "Due")
                    .reduce((sum, m) => sum + m.amount_inr, 0),
                ),
              ],
            ]}
          />
          {data.milestones.length === 0 && (
            <p>No payment milestones have been recorded.</p>
          )}
          <Link
            className="underline"
            href={`/payments?project=${encodeURIComponent(projectId)}`}
          >
            View payment milestones
          </Link>
        </>
      )}
    </AnalysisCard>
  );
}

function BoqAnalysis({ projectId }: { projectId: string }) {
  const query = useQuery({
    queryKey: ["analytics-boq", projectId],
    queryFn: () => read(projectId, "boq", boqSchema),
    retry: false,
  });
  const data = query.data;
  if (isForbidden(data)) return null;
  return (
    <AnalysisCard
      title="BOQ estimate totals"
      loading={query.isPending}
      error={query.error?.message}
      fetching={query.isFetching}
      onRefresh={() => void query.refetch()}
    >
      {data && (
        <>
          <Figures
            values={[
              ["BOQ lines", String(data.lines.length)],
              ["Taxable subtotal", currency(data.subtotal)],
              ["Calculated GST", currency(data.gst)],
              ["Estimated total", currency(data.grandTotal)],
            ]}
          />
          {data.lines.length === 0 && <p>No BOQ lines have been recorded.</p>}
          <Link
            className="underline"
            href={`/boq?project=${encodeURIComponent(projectId)}`}
          >
            View BOQ details
          </Link>
        </>
      )}
    </AnalysisCard>
  );
}

function ScheduleAnalysis({ projectId }: { projectId: string }) {
  const query = useQuery({
    queryKey: ["analytics-schedule", projectId],
    queryFn: () => read(projectId, "dashboard", scheduleSchema),
    retry: false,
  });
  const data = query.data;
  if (isForbidden(data)) return null;
  return (
    <AnalysisCard
      title="Recorded project progress"
      loading={query.isPending}
      error={query.error?.message}
      fetching={query.isFetching}
      onRefresh={() => void query.refetch()}
    >
      {data && (
        <>
          <Figures
            values={[
              ["Completion", `${data.project.progressPercent}%`],
              ["Days on site", String(data.project.daysOnSite)],
              ["Days remaining", String(data.project.daysRemaining)],
              [
                "Completed milestones",
                `${data.milestones.filter((m) => m.status === "Done").length} / ${data.milestones.length}`,
              ],
            ]}
          />
          {data.milestones.length === 0 && (
            <p>No project milestones have been recorded.</p>
          )}
          <Link
            className="underline"
            href={`/schedule?project=${encodeURIComponent(projectId)}`}
          >
            View project schedule
          </Link>
        </>
      )}
    </AnalysisCard>
  );
}

function AnalysisCard({
  title,
  loading,
  error,
  fetching,
  onRefresh,
  children,
}: {
  title: string;
  loading: boolean;
  error?: string;
  fetching: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="space-y-4 rounded-2xl border border-white/15 bg-[#131211] p-5 text-sm"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      {loading ? (
        <p role="status">Loading recorded data…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        children
      )}
      <button
        type="button"
        className="rounded-full border border-white/20 px-4 py-2 disabled:opacity-50"
        disabled={fetching}
        onClick={onRefresh}
      >
        {fetching ? "Refreshing…" : `Refresh ${title.toLowerCase()}`}
      </button>
    </section>
  );
}

function Figures({ values }: { values: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-5">
      {values.map(([label, value]) => (
        <div key={label}>
          <dt className="text-white/60">{label}</dt>
          <dd className="mt-2 text-lg font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

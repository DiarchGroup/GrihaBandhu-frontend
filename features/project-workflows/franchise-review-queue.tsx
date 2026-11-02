"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  displayDate,
  franchiseFunnelSchema,
  franchisePageSchema,
  franchiseReviewSchema,
  pagePath,
  workflowRequest,
  type FranchiseReview,
} from "./api";
import FranchiseReviewHistory from "./franchise-review-history";
import { buttonClass, Failure, fieldClass, LoadMore, Panel } from "./ui";

export default function FranchiseReviewQueue() {
  const query = useInfiniteQuery({
    queryKey: ["franchise-review-pages"],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      workflowRequest(
        pagePath("franchise/reviews", pageParam),
        franchisePageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const funnel = useQuery({
    queryKey: ["franchise-review-funnel"],
    queryFn: () =>
      workflowRequest("franchise/reviews/funnel", franchiseFunnelSchema),
    retry: false,
  });
  const [status, setStatus] = useState("");
  const records = query.data?.pages.flatMap((page) => page.items) ?? [];
  const visible = status
    ? records.filter((row) => row.status === status)
    : records;
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 py-5 text-white">
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Franchise application review</>}
      />
      <p className="text-sm text-white/65">
        Internal triage and unverified qualification notes. These records do not
        approve a franchise, reserve territory, change CRM sales stages or send
        customer communications.
      </p>
      <Panel title="Recorded application totals">
        {funnel.isPending ? (
          <p role="status" className="workspace-state">
            Loading application totals…
          </p>
        ) : funnel.isError ? (
          <p role="alert" className="workspace-state">
            {funnel.error.message}{" "}
            <Button
              dark
              variant="secondary"
              type="button"
              className="underline"
              onClick={() => void funnel.refetch()}
            >
              Retry totals
            </Button>
          </p>
        ) : funnel.data ? (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <dt className="text-sm text-white/60">
                All submitted applications
              </dt>
              <dd className="text-2xl">{funnel.data.total}</dd>
            </div>
            {Object.entries(funnel.data.statuses).map(([label, count]) => (
              <div key={label}>
                <dt className="text-sm text-white/60">
                  {label.replace(/_/g, " ")}
                </dt>
                <dd className="text-2xl">{count}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className="text-sm text-white/60">
          Counts cover captured applications and their internal review records.
          They are not CRM conversion or revenue metrics.
        </p>
      </Panel>
      <Panel title="Applications">
        <div className="flex flex-wrap items-end gap-4">
          <label>
            Filter loaded applications
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={fieldClass}
            >
              <option value="">All loaded statuses</option>
              <option value="NEW">New</option>
              <option value="REVIEWING">Reviewing</option>
              <option value="INFORMATION_REQUIRED">Information required</option>
              <option value="NOT_PROCEEDING">Not proceeding</option>
            </select>
          </label>
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={query.isFetching || funnel.isFetching}
            onClick={() => {
              void query.refetch();
              void funnel.refetch();
            }}
            className="underline"
          >
            Refresh applications
          </Button>
        </div>
        {query.isPending ? (
          <p role="status" className="workspace-state">
            Loading franchise applications…
          </p>
        ) : query.isError ? (
          <p role="alert" className="workspace-state">
            {query.error.message}
          </p>
        ) : records.length === 0 ? (
          <p>No franchise applications have been captured.</p>
        ) : visible.length === 0 ? (
          <p>
            No loaded applications match this filter. Load older records to
            continue reviewing.
          </p>
        ) : null}
        {visible.map((row) => (
          <FranchiseReviewCard
            key={`${row.applicationId}:${row.revision}`}
            row={row}
          />
        ))}
        <LoadMore
          hasNext={!!query.hasNextPage}
          pending={query.isFetchingNextPage}
          onLoad={() => void query.fetchNextPage()}
        />
      </Panel>
    </div>
  );
}
function FranchiseReviewCard({ row }: { row: FranchiseReview }) {
  const client = useQueryClient();
  const [status, setStatus] = useState(row.status);
  const [note, setNote] = useState(row.note);
  const [budget, setBudget] = useState(row.qualification?.budgetRange ?? "");
  const [experience, setExperience] = useState(
    row.qualification?.experience ?? "",
  );
  const [territory, setTerritory] = useState(
    row.qualification?.territory ?? "",
  );
  const [operatorNotes, setOperatorNotes] = useState(
    row.qualification?.operatorNotes ?? "",
  );
  const mutation = useMutation({
    mutationFn: () =>
      workflowRequest(
        `franchise/reviews/${encodeURIComponent(row.applicationId)}`,
        franchiseReviewSchema,
        {
          expectedRevision: row.revision,
          status,
          note: note.trim(),
          qualification: {
            budgetRange: budget.trim(),
            experience: experience.trim(),
            territory: territory.trim(),
            operatorNotes: operatorNotes.trim(),
          },
        },
        "PATCH",
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["franchise-review-pages"] });
      void client.invalidateQueries({ queryKey: ["franchise-review-funnel"] });
    },
  });
  return (
    <article
      aria-label={`Franchise application ${row.name}`}
      className="space-y-4 rounded-xl border border-white/15 p-4"
    >
      <h3 className="text-lg font-semibold">
        {row.name} · {row.status.replace(/_/g, " ")}
      </h3>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-white/60">Phone</dt>
          <dd>{row.phone}</dd>
        </div>
        <div>
          <dt className="text-white/60">City</dt>
          <dd>{row.city || "Not recorded"}</dd>
        </div>
        <div>
          <dt className="text-white/60">Submitted</dt>
          <dd>{displayDate(row.submittedAt)}</dd>
        </div>
        <div>
          <dt className="text-white/60">Last review</dt>
          <dd>{displayDate(row.updatedAt)}</dd>
        </div>
      </dl>
      <form
        aria-label={`Review application ${row.name}`}
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!mutation.isPending) mutation.mutate();
        }}
      >
        <fieldset
          disabled={mutation.isPending}
          className="grid gap-4 sm:grid-cols-2"
        >
          <label>
            Internal review status
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as FranchiseReview["status"])
              }
              className={fieldClass}
            >
              <option value="NEW">New</option>
              <option value="REVIEWING">Reviewing</option>
              <option value="INFORMATION_REQUIRED">Information required</option>
              <option value="NOT_PROCEEDING">Not proceeding</option>
            </select>
          </label>
          <label>
            Reported budget range
            <input
              maxLength={200}
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label>
            Reported experience
            <input
              maxLength={1000}
              value={experience}
              onChange={(event) => setExperience(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label>
            Requested territory
            <input
              maxLength={500}
              value={territory}
              onChange={(event) => setTerritory(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="sm:col-span-2">
            Internal qualification notes
            <textarea
              maxLength={2000}
              value={operatorNotes}
              onChange={(event) => setOperatorNotes(event.target.value)}
              className={fieldClass}
              rows={2}
            />
          </label>
          <label className="sm:col-span-2">
            Review note
            <textarea
              required
              minLength={3}
              maxLength={4000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={fieldClass}
              rows={3}
            />
          </label>
          <Button
            dark
            variant="primary"
            className={`${buttonClass} justify-self-start`}
          >
            {mutation.isPending ? "Saving review…" : "Save franchise review"}
          </Button>
        </fieldset>
        <Failure error={mutation.error} />
      </form>
      <FranchiseReviewHistory
        applicationId={row.applicationId}
        name={row.name}
      />
    </article>
  );
}

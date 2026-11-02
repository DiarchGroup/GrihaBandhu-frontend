"use client";
import { Button } from "@/components/ui/button";

import { useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  displayDate,
  money,
  pagePath,
  projectWorkflowPath,
  proposalPageSchema,
  proposalSchema,
  sourcePageSchema,
  workflowRequest,
  type Proposal,
} from "./api";
import { buttonClass, Failure, fieldClass, LoadMore, Panel } from "./ui";

export default function Proposals({
  projectId,
  canCreate,
  canDecide,
}: {
  projectId: string;
  canCreate: boolean;
  canDecide: boolean;
}) {
  const query = useInfiniteQuery({
    queryKey: ["project-proposals", projectId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      workflowRequest(
        pagePath(projectWorkflowPath(projectId, "proposals"), pageParam),
        proposalPageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const records = query.data?.pages.flatMap((page) => page.items) ?? [];
  const [replacement, setReplacement] = useState<Proposal | null>(null);
  return (
    <Panel title="Project scope proposals">
      <p className="text-sm text-white/65">
        Versioned scope proposals reference a recorded verified BOQ snapshot.
        Publishing makes a proposal available here; it does not send it
        externally. A scope decision is not a legal signature, contract or
        payment and does not change CRM sales status.
      </p>
      <Button
        dark
        variant="secondary"
        type="button"
        className="underline"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Refresh proposals
      </Button>
      {canCreate && (
        <ProposalForm
          key={`${projectId}:${replacement?.id ?? "new"}`}
          projectId={projectId}
          previous={replacement}
          onDone={() => setReplacement(null)}
        />
      )}
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading scope proposals…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : records.length === 0 ? (
        <p>No scope proposals have been recorded.</p>
      ) : null}
      {records.map((row) => (
        <ProposalCard
          key={`${row.id}:${row.revision}`}
          projectId={projectId}
          row={row}
          canCreate={canCreate}
          canDecide={canDecide}
          onVersion={() => setReplacement(row)}
        />
      ))}
      <LoadMore
        hasNext={!!query.hasNextPage}
        pending={query.isFetchingNextPage}
        onLoad={() => void query.fetchNextPage()}
      />
    </Panel>
  );
}
function ProposalForm({
  projectId,
  previous,
  onDone,
}: {
  projectId: string;
  previous: Proposal | null;
  onDone: () => void;
}) {
  const client = useQueryClient();
  const requestKey = useRef<string | null>(null);
  const sources = useInfiniteQuery({
    queryKey: ["proposal-sources", projectId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      workflowRequest(
        pagePath(projectWorkflowPath(projectId, "proposal-sources"), pageParam),
        sourcePageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const options = sources.data?.pages.flatMap((page) => page.items) ?? [];
  const [source, setSource] = useState("");
  const [title, setTitle] = useState(previous?.title ?? "");
  const [scope, setScope] = useState(previous?.scopeText ?? "");
  const [exclusions, setExclusions] = useState(previous?.exclusionsText ?? "");
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: () => {
      requestKey.current ??= crypto.randomUUID();
      return workflowRequest(
        projectWorkflowPath(projectId, "proposals"),
        proposalSchema,
        {
          requestKey: requestKey.current,
          estimateVersionId: source,
          title: title.trim(),
          scopeText: scope.trim(),
          exclusionsText: exclusions.trim(),
          ...(previous ? { supersedesId: previous.id } : {}),
        },
      );
    },
    onSuccess: () => {
      requestKey.current = null;
      setSource("");
      setTitle("");
      setScope("");
      setExclusions("");
      setNotice(
        "Draft proposal saved. Publish it when ready for a scope decision.",
      );
      void client.invalidateQueries({
        queryKey: ["project-proposals", projectId],
      });
      onDone();
    },
  });
  const changed = () => {
    requestKey.current = null;
    setNotice("");
  };
  return (
    <form
      aria-label={
        previous ? "Create proposal version" : "Create scope proposal"
      }
      className="space-y-4 rounded-xl border border-white/15 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      <h3 className="font-semibold">
        {previous
          ? `New version of ${previous.title}`
          : "Create a scope proposal"}
      </h3>
      {sources.isPending ? (
        <p role="status" className="workspace-state">
          Loading verified BOQ snapshots…
        </p>
      ) : sources.isError ? (
        <p role="alert" className="workspace-state">
          {sources.error.message}{" "}
          <Button
            dark
            variant="secondary"
            type="button"
            className="underline"
            onClick={() => void sources.refetch()}
          >
            Retry BOQ snapshots
          </Button>
        </p>
      ) : options.length === 0 ? (
        <p>
          No eligible verified BOQ snapshots are available. Publish a verified
          estimate and create its immutable snapshot before preparing a
          proposal.
        </p>
      ) : null}
      <fieldset
        disabled={mutation.isPending || !options.length}
        className="grid gap-4 sm:grid-cols-2"
      >
        <label className="sm:col-span-2">
          Verified BOQ snapshot
          <select
            required
            value={source}
            onChange={(event) => {
              setSource(event.target.value);
              changed();
            }}
            className={fieldClass}
          >
            <option value="">Choose a recorded snapshot</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.estimateId} · Snapshot {option.snapshotVersion} ·{" "}
                {money(option.grandTotalInr)}
              </option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2">
          Proposal title
          <input
            required
            minLength={3}
            maxLength={200}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              changed();
            }}
            className={fieldClass}
          />
        </label>
        <label className="sm:col-span-2">
          Included scope
          <textarea
            required
            minLength={3}
            maxLength={10000}
            value={scope}
            onChange={(event) => {
              setScope(event.target.value);
              changed();
            }}
            className={fieldClass}
            rows={4}
          />
        </label>
        <label className="sm:col-span-2">
          Exclusions and assumptions (optional)
          <textarea
            maxLength={5000}
            value={exclusions}
            onChange={(event) => {
              setExclusions(event.target.value);
              changed();
            }}
            className={fieldClass}
            rows={3}
          />
        </label>
        <div className="flex flex-wrap gap-4 sm:col-span-2">
          <Button dark variant="primary" className={buttonClass}>
            {mutation.isPending ? "Saving proposal…" : "Save draft proposal"}
          </Button>
          {previous && (
            <Button
              dark
              variant="secondary"
              type="button"
              className="underline"
              onClick={onDone}
            >
              Cancel new version
            </Button>
          )}
        </div>
      </fieldset>
      <LoadMore
        hasNext={!!sources.hasNextPage}
        pending={sources.isFetchingNextPage}
        onLoad={() => void sources.fetchNextPage()}
      />
      <Failure error={mutation.error} />
      <p role="status" className="workspace-state text-sm">
        {notice}
      </p>
    </form>
  );
}
function ProposalCard({
  projectId,
  row,
  canCreate,
  canDecide,
  onVersion,
}: {
  projectId: string;
  row: Proposal;
  canCreate: boolean;
  canDecide: boolean;
  onVersion: () => void;
}) {
  const client = useQueryClient();
  const [withdrawNote, setWithdrawNote] = useState("");
  const [decisionNote, setDecisionNote] = useState("");
  const [decision, setDecision] = useState<
    "" | "ACCEPTED" | "CHANGES_REQUESTED" | "DEFERRED"
  >("");
  const refresh = () => {
    void client.invalidateQueries({
      queryKey: ["project-proposals", projectId],
    });
  };
  const publish = useMutation({
    mutationFn: () =>
      workflowRequest(
        projectWorkflowPath(
          projectId,
          `proposals/${encodeURIComponent(row.id)}/publish`,
        ),
        proposalSchema,
        { expectedRevision: row.revision },
      ),
    onSuccess: refresh,
  });
  const withdraw = useMutation({
    mutationFn: () =>
      workflowRequest(
        projectWorkflowPath(
          projectId,
          `proposals/${encodeURIComponent(row.id)}/withdraw`,
        ),
        proposalSchema,
        { expectedRevision: row.revision, note: withdrawNote.trim() },
      ),
    onSuccess: refresh,
  });
  const decide = useMutation({
    mutationFn: () => {
      if (!decision) throw new Error("Choose a scope decision.");
      return workflowRequest(
        projectWorkflowPath(
          projectId,
          `proposals/${encodeURIComponent(row.id)}/decision`,
        ),
        proposalSchema,
        {
          expectedRevision: row.revision,
          status: decision,
          note: decisionNote.trim(),
        },
        "PATCH",
      );
    },
    onSuccess: refresh,
  });
  const busy = publish.isPending || withdraw.isPending || decide.isPending;
  return (
    <article
      aria-label={`${row.title} proposal version ${row.version}`}
      className="space-y-4 rounded-xl border border-white/15 p-4"
    >
      <h3 className="font-semibold">
        {row.title} · Version {row.version} · {row.status.replace(/_/g, " ")}
      </h3>
      <p className="text-sm text-white/65">
        BOQ snapshot {row.estimate.snapshotVersion} ·{" "}
        {money(row.estimate.grandTotalInr)} · Recorded{" "}
        {displayDate(row.createdAt)}
      </p>
      <section className="space-y-2 feature-workspace">
        <h4 className="font-semibold">Included scope</h4>
        <p className="whitespace-pre-wrap text-sm">{row.scopeText}</p>
        <h4 className="font-semibold">Exclusions and assumptions</h4>
        <p className="whitespace-pre-wrap text-sm">{row.exclusionsText}</p>
      </section>
      {row.decisionNote && (
        <p className="whitespace-pre-wrap text-sm">
          Recorded decision: {row.decisionNote}
        </p>
      )}
      {canCreate && row.status === "DRAFT" && (
        <Button
          dark
          variant="primary"
          type="button"
          disabled={busy}
          onClick={() => publish.mutate()}
          className={buttonClass}
        >
          {publish.isPending ? "Publishing…" : "Publish scope proposal"}
        </Button>
      )}
      {canCreate &&
        ["CHANGES_REQUESTED", "DEFERRED", "WITHDRAWN"].includes(row.status) && (
          <Button
            dark
            variant="secondary"
            type="button"
            disabled={busy}
            onClick={onVersion}
            className="underline"
          >
            Prepare new proposal version
          </Button>
        )}
      {canDecide && row.status === "PUBLISHED" && (
        <form
          aria-label="Record scope decision"
          className="space-y-3 rounded-lg border border-white/15 p-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) decide.mutate();
          }}
        >
          <p className="text-sm text-white/65">
            Record your scope decision as the assigned homeowner. Acceptance
            here does not sign a legal contract or collect payment.
          </p>
          <fieldset disabled={busy} className="space-y-3">
            <label>
              Scope decision
              <select
                required
                value={decision}
                onChange={(event) =>
                  setDecision(event.target.value as typeof decision)
                }
                className={fieldClass}
              >
                <option value="">Choose your decision</option>
                <option value="ACCEPTED">Accept scope</option>
                <option value="CHANGES_REQUESTED">Request scope changes</option>
                <option value="DEFERRED">Defer decision</option>
              </select>
            </label>
            <label>
              Scope decision note
              <textarea
                required
                minLength={3}
                maxLength={4000}
                value={decisionNote}
                onChange={(event) => setDecisionNote(event.target.value)}
                className={fieldClass}
                rows={3}
              />
            </label>
            <Button dark variant="primary" className={buttonClass}>
              {decide.isPending ? "Saving decision…" : "Save scope decision"}
            </Button>
          </fieldset>
        </form>
      )}
      {canCreate && ["DRAFT", "PUBLISHED"].includes(row.status) && (
        <details className="rounded-lg border border-white/15 p-3">
          <summary className="cursor-pointer">Withdraw this proposal</summary>
          <form
            aria-label="Withdraw scope proposal"
            className="mt-3 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy) withdraw.mutate();
            }}
          >
            <fieldset disabled={busy}>
              <label>
                Withdrawal note
                <textarea
                  required
                  minLength={3}
                  maxLength={4000}
                  value={withdrawNote}
                  onChange={(event) => setWithdrawNote(event.target.value)}
                  className={fieldClass}
                  rows={2}
                />
              </label>
              <Button dark variant="primary" className={`${buttonClass} mt-3`}>
                {withdraw.isPending
                  ? "Withdrawing…"
                  : "Confirm proposal withdrawal"}
              </Button>
            </fieldset>
          </form>
        </details>
      )}
      <Failure error={publish.error ?? withdraw.error ?? decide.error} />
    </article>
  );
}

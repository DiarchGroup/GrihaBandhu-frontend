"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { hasPermission, PERMISSIONS, toProjectAccess } from "@/lib/permissions";
import {
  availabilityLabel,
  contractorPagePath,
  contractorPath,
  contractorPlanSchema,
  contractorRequest,
  contractorWrite,
  optionPageSchema,
  planPageSchema,
  type ContractorPlan,
} from "./api";
export default function ProjectContractors({
  projectId,
}: {
  projectId: string;
}) {
  return <ProjectPlans key={projectId} projectId={projectId} />;
}
function ProjectPlans({ projectId }: { projectId: string }) {
  const enclosing = useOptionalProjectAccess();
  const context = enclosing?.projectId === projectId ? enclosing : null;
  const access = useQuery({
    queryKey: ["contractor-project-access", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "me"),
    enabled: !context,
    retry: false,
  });
  const permissions =
    context?.access ??
    (!isForbidden(access.data) ? toProjectAccess(access.data) : null);
  const canRead = hasPermission(permissions, PERMISSIONS.projectView);
  const canEdit = hasPermission(permissions, PERMISSIONS.projectEdit);
  const query = useInfiniteQuery({
    queryKey: ["contractor-plans", projectId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      contractorRequest(
        contractorPagePath(
          contractorPath(projectId, "contractor-plans"),
          pageParam,
        ),
        planPageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: canRead,
    retry: false,
  });
  if (!context && access.isPending)
    return (
      <p role="status" className="workspace-state">
        Checking contractor plan access…
      </p>
    );
  if (!context && access.isError)
    return (
      <p role="alert" className="workspace-state">
        {access.error.message}{" "}
        <Button
          dark
          variant="secondary"
          type="button"
          onClick={() => void access.refetch()}
          className="underline"
        >
          Retry plan access
        </Button>
      </p>
    );
  if (!canRead)
    return (
      <p className="workspace-state">
        Contractor plans are unavailable for this project.
      </p>
    );
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section
      aria-label="Project contractor plans"
      className="space-y-5 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Contractor planning</>}
      />
      <p className="text-sm text-white/65">
        These are internal project plans from organization roster records. They
        do not reserve, dispatch or confirm a contractor. Availability is
        self-reported; professional credentials are not verified here.
      </p>
      <Button
        dark
        variant="secondary"
        type="button"
        className="underline"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Refresh contractor plans
      </Button>
      {canEdit && <PlanForm projectId={projectId} />}
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading project plans…
        </p>
      ) : query.isError && !query.data ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : !rows.length ? (
        <p>No contractor plans have been recorded for this project.</p>
      ) : (
        rows.map((row) => (
          <PlanRow
            key={row.id}
            projectId={projectId}
            row={row}
            canEdit={canEdit}
          />
        ))
      )}
      {query.isRefetchError && (
        <p role="alert" className="workspace-state">
          {query.error.message} Loaded records are retained.
        </p>
      )}
      {query.isFetchNextPageError && (
        <p role="alert" className="workspace-state">
          {query.error.message} Retry loading older plans.
        </p>
      )}
      {query.hasNextPage && (
        <Button
          dark
          variant="secondary"
          type="button"
          className="underline"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Load older contractor plans
        </Button>
      )}
    </section>
  );
}
function PlanForm({ projectId }: { projectId: string }) {
  const client = useQueryClient();
  const key = useRef<string | null>(null);
  const [contractor, setContractor] = useState("");
  const [notes, setNotes] = useState("");
  const options = useInfiniteQuery({
    queryKey: ["contractor-options", projectId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      contractorRequest(
        contractorPagePath(
          contractorPath(projectId, "contractor-options"),
          pageParam,
        ),
        optionPageSchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const rows = options.data?.pages.flatMap((page) => page.items) ?? [];
  const mutation = useMutation({
    mutationFn: () => {
      key.current ??= crypto.randomUUID();
      return contractorWrite(
        contractorPath(projectId, "contractor-plans"),
        contractorPlanSchema,
        {
          requestKey: key.current,
          contractorId: contractor,
          notes: notes.trim(),
        },
      );
    },
    onSuccess: () => {
      key.current = null;
      setContractor("");
      setNotes("");
      void client.invalidateQueries({
        queryKey: ["contractor-plans", projectId],
      });
    },
  });
  return (
    <form
      aria-label="Record contractor plan"
      className="space-y-4 rounded-xl border border-white/15 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
      onChange={() => {
        key.current = null;
      }}
    >
      <h2 className="text-lg font-semibold">Record a project plan</h2>
      {options.isPending ? (
        <p role="status" className="workspace-state">
          Loading eligible roster entries…
        </p>
      ) : options.isError ? (
        <p role="alert" className="workspace-state">
          {options.error.message}{" "}
          <Button
            dark
            variant="secondary"
            type="button"
            className="underline"
            onClick={() => void options.refetch()}
          >
            Retry roster options
          </Button>
        </p>
      ) : !rows.length ? (
        <p>
          No active, internally reviewed roster entries are available. An
          organization administrator can add and review a record; contractor
          confirmation still needs to happen separately.
        </p>
      ) : (
        <label>
          Contractor to plan
          <select
            required
            value={contractor}
            disabled={mutation.isPending}
            onChange={(event) => setContractor(event.target.value)}
            className="mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-2"
          >
            <option value="">Choose an internal roster entry</option>
            {rows.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name} · {row.trade} · {row.city} ·{" "}
                {availabilityLabel(row.availability)}
              </option>
            ))}
          </select>
        </label>
      )}
      {options.hasNextPage && (
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={options.isFetchingNextPage}
          className="underline"
          onClick={() => void options.fetchNextPage()}
        >
          Load more eligible roster entries
        </Button>
      )}
      <label className="block">
        Private project-team planning notes
        <textarea
          maxLength={2000}
          value={notes}
          disabled={mutation.isPending}
          onChange={(event) => setNotes(event.target.value)}
          className="mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-2"
        />
      </label>
      {mutation.isError && (
        <p role="alert" className="workspace-state">
          {mutation.error.message} Your edits are retained; unchanged retries
          reuse the same request key.
        </p>
      )}
      <Button
        dark
        variant="primary"
        disabled={mutation.isPending || !contractor}
        className="rounded-full bg-[#C9A24D] px-4 py-2 font-semibold text-black"
      >
        {mutation.isPending ? "Saving plan…" : "Save contractor plan"}
      </Button>
    </form>
  );
}
function PlanRow({
  projectId,
  row,
  canEdit,
}: {
  projectId: string;
  row: ContractorPlan;
  canEdit: boolean;
}) {
  const client = useQueryClient();
  const [cancel, setCancel] = useState<ContractorPlan | null>(null);
  const [note, setNote] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      contractorWrite(
        `${contractorPath(projectId, "contractor-plans")}/${encodeURIComponent(row.id)}/cancel`,
        contractorPlanSchema,
        { expectedRevision: cancel?.revision, note: note.trim() },
        "PATCH",
      ),
    onSuccess: () => {
      setCancel(null);
      setNote("");
      void client.invalidateQueries({
        queryKey: ["contractor-plans", projectId],
      });
    },
  });
  return (
    <article
      aria-label={`${row.contractor.name} contractor plan`}
      className="space-y-3 rounded-xl border border-white/15 p-4"
    >
      <h2 className="text-lg font-semibold">{row.contractor.name}</h2>
      <p>
        {row.contractor.trade} · {row.contractor.city}
      </p>
      <p>
        {row.status === "PLANNED"
          ? "Planned only — contractor not confirmed"
          : "Planning record cancelled"}
      </p>
      <p>{availabilityLabel(row.contractor.availability)}</p>
      {(row.contractor.status !== "ACTIVE" ||
        row.contractor.internalReview !== "REVIEWED") && (
        <p className="text-amber-200">
          The roster record needs project-team review before proceeding.
        </p>
      )}
      {row.managementNotes && (
        <p className="whitespace-pre-wrap">
          Project-team notes: {row.managementNotes}
        </p>
      )}
      {row.cancellationNote && (
        <p className="whitespace-pre-wrap">
          Cancellation note: {row.cancellationNote}
        </p>
      )}
      {canEdit && row.status === "PLANNED" && (
        <Button
          dark
          variant="secondary"
          type="button"
          className="underline"
          onClick={() => setCancel(row)}
        >
          Cancel planning record
        </Button>
      )}
      {cancel && (
        <form
          aria-label={`Cancel plan for ${row.contractor.name}`}
          className="space-y-3 border-t border-white/15 pt-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!mutation.isPending) mutation.mutate();
          }}
        >
          <label>
            Cancellation reason
            <textarea
              required
              minLength={3}
              maxLength={1000}
              value={note}
              disabled={mutation.isPending}
              onChange={(event) => setNote(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-2"
            />
          </label>
          {mutation.isError && (
            <p role="alert" className="workspace-state">
              {mutation.error.message} Your reason is retained.
            </p>
          )}
          <div className="flex gap-4">
            <Button
              dark
              variant="primary"
              disabled={mutation.isPending || note.trim().length < 3}
              className="rounded-full border border-white/20 px-4 py-2"
            >
              Confirm cancel planning record
            </Button>
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={mutation.isPending}
              onClick={() => setCancel(null)}
            >
              Keep planning record
            </Button>
          </div>
        </form>
      )}
    </article>
  );
}

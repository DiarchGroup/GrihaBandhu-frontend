"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { useAccountSubject } from "./account-scope";
import { accountRequest } from "./api";
import { erasureRequestSchema, erasureStatusLabel } from "./erasure-requests";
const adminRowSchema = erasureRequestSchema.extend({
  account: z.object({ name: z.string(), email: z.string() }),
});
const queueSchema = z.object({
  items: z.array(adminRowSchema),
  nextBefore: z.string().nullable(),
  executionSupported: z.literal(false),
  retainedRecordsMessage: z.string(),
});
export default function ErasureQueue() {
  const subject = useAccountSubject();
  const [status, setStatus] = useState("");
  const query = useInfiniteQuery({
    queryKey: ["privacy-erasure-queue", subject, status],
    enabled: !!subject,
    initialPageParam: "",
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (pageParam) params.set("before", pageParam);
      return accountRequest(`privacy/erasure-requests?${params}`, queueSchema);
    },
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  if (!subject)
    return <p className="workspace-state">Account access is unavailable.</p>;
  return (
    <section
      aria-label="Erasure request review queue"
      className="space-y-5 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Account erasure review</>}
      />
      <p className="max-w-3xl text-white/70">
        Record internal review and retention-policy status. No account, project,
        financial or audit data is erased here; execution needs a separate
        authorized process.
      </p>
      <div className="flex flex-wrap gap-4">
        <label>
          Status filter
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="ml-2 rounded-lg border border-white/20 bg-black p-2"
          >
            <option value="">Active requests</option>
            <option value="REQUESTED">Requested</option>
            <option value="REVIEWING">Under review</option>
            <option value="AWAITING_POLICY">Awaiting policy</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </label>
        <Button
          dark
          variant="secondary"
          type="button"
          className="underline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh privacy queue
        </Button>
      </div>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading privacy requests…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : !items.length ? (
        <p>No requests match this filter.</p>
      ) : (
        items.map((item) => <ReviewRequest key={item.id} item={item} />)
      )}
      {query.hasNextPage && (
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetchingNextPage}
          className="underline"
          onClick={() => void query.fetchNextPage()}
        >
          Load older privacy requests
        </Button>
      )}
    </section>
  );
}
function ReviewRequest({ item }: { item: z.infer<typeof adminRowSchema> }) {
  const subject = useAccountSubject();
  const client = useQueryClient();
  const [status, setStatus] = useState<"REVIEWING" | "AWAITING_POLICY">(
    "REVIEWING",
  );
  const [note, setNote] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      accountRequest(
        `privacy/erasure-requests/${encodeURIComponent(item.id)}/review`,
        erasureRequestSchema,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            status,
            note: note.trim(),
            revision: item.revision,
          }),
        },
      ),
    onSuccess: () => {
      setNote("");
      void client.invalidateQueries({
        queryKey: ["privacy-erasure-queue", subject],
      });
    },
  });
  return (
    <article
      aria-label={`Erasure request for ${item.account.email}`}
      className="space-y-3 rounded-xl border border-white/15 bg-[#131211] p-5"
    >
      <h2 className="font-semibold">
        {item.account.name} · {item.account.email}
      </h2>
      <p>
        {erasureStatusLabel(item.status)} · Submitted{" "}
        {new Date(item.createdAt).toLocaleString()} · Revision {item.revision}
      </p>
      <p className="whitespace-pre-wrap">{item.reason}</p>
      {item.reviewNote && (
        <p className="whitespace-pre-wrap">
          Recorded review: {item.reviewNote}
        </p>
      )}
      {item.status !== "WITHDRAWN" && (
        <form
          aria-label={`Review erasure request for ${item.account.email}`}
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!mutation.isPending) mutation.mutate();
          }}
        >
          <label>
            Review status
            <select
              value={status}
              disabled={mutation.isPending}
              onChange={(event) =>
                setStatus(event.target.value as "REVIEWING" | "AWAITING_POLICY")
              }
              className="ml-2 rounded-lg border border-white/20 bg-black p-2"
            >
              <option value="REVIEWING">Under review</option>
              <option value="AWAITING_POLICY">Awaiting retention policy</option>
            </select>
          </label>
          <label className="block">
            Review note
            <textarea
              required
              minLength={5}
              maxLength={2000}
              value={note}
              disabled={mutation.isPending}
              onChange={(event) => setNote(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-3"
            />
          </label>
          {mutation.isError && (
            <p role="alert" className="workspace-state">
              {mutation.error.message} Your note is retained; refresh the queue
              before retrying a conflict.
            </p>
          )}
          <Button
            dark
            variant="primary"
            disabled={mutation.isPending || note.trim().length < 5}
            className="rounded-full border border-white/30 px-4 py-2"
          >
            {mutation.isPending ? "Saving…" : "Save erasure review"}
          </Button>
        </form>
      )}
    </article>
  );
}

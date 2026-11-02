"use client";
import { Button } from "@/components/ui/button";

import { useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { useAccountSubject } from "./account-scope";
import { accountRequest } from "./api";
export const erasureRequestSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["REQUESTED", "REVIEWING", "AWAITING_POLICY", "WITHDRAWN"]),
  reason: z.string(),
  revision: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
  reviewedAt: z.string().nullable(),
  reviewNote: z.string().nullable(),
});
export type ErasureRequest = z.infer<typeof erasureRequestSchema>;
export const erasurePageSchema = z.object({
  items: z.array(erasureRequestSchema),
  nextBefore: z.string().nullable(),
  executionSupported: z.literal(false),
  retainedRecordsMessage: z.string(),
});
const label = (status: string) =>
  ({
    REQUESTED: "Requested",
    REVIEWING: "Under review",
    AWAITING_POLICY: "Awaiting retention policy",
    WITHDRAWN: "Withdrawn",
  })[status] ?? status;
export default function ErasureRequests() {
  const subject = useAccountSubject();
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const key = useRef<string | null>(null);
  const query = useInfiniteQuery({
    queryKey: ["own-erasure-requests", subject],
    enabled: !!subject,
    initialPageParam: "",
    queryFn: ({ pageParam }) =>
      accountRequest(
        `account/erasure-requests${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ""}`,
        erasurePageSchema,
      ),
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const active = items.find((item) => item.status !== "WITHDRAWN");
  const create = useMutation({
    mutationFn: () => {
      key.current ??= crypto.randomUUID();
      return accountRequest("account/erasure-requests", erasureRequestSchema, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestKey: key.current,
          reason: reason.trim(),
        }),
      });
    },
    onSuccess: () => {
      setReason("");
      key.current = null;
      void client.invalidateQueries({
        queryKey: ["own-erasure-requests", subject],
      });
    },
  });
  if (!subject)
    return <p className="workspace-state">Account access is unavailable.</p>;
  return (
    <section
      aria-label="Account erasure requests"
      className="space-y-4 rounded-xl border border-white/15 bg-[#131211] p-5 feature-workspace"
    >
      <h2 className="text-lg font-semibold">Request account erasure review</h2>
      <p className="text-sm text-white/70">
        Submit a request for internal review. No account, project, financial or
        audit records are deleted through this form. Retention policy and an
        authorized execution process are still required.
      </p>
      <Button
        dark
        variant="secondary"
        type="button"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
        className="underline"
      >
        Refresh erasure requests
      </Button>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading requests…
        </p>
      ) : query.isError && !query.data ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : (
        <>
          {query.isError && !query.isFetchNextPageError && (
            <p role="alert" className="workspace-state">
              Request history could not be refreshed. Showing the last loaded
              records.
            </p>
          )}
          {!active && (
            <form
              aria-label="Request erasure review"
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!create.isPending) create.mutate();
              }}
            >
              <label className="block">
                Reason for review
                <textarea
                  required
                  minLength={5}
                  maxLength={2000}
                  value={reason}
                  disabled={create.isPending}
                  onChange={(event) => {
                    setReason(event.target.value);
                    key.current = null;
                  }}
                  className="mt-1 block w-full rounded-lg border border-white/20 bg-black/30 p-3"
                />
              </label>
              <p className="text-sm text-white/60">
                Avoid including passwords, payment details or sensitive
                documents in your reason.
              </p>
              {create.isError && (
                <p role="alert" className="workspace-state">
                  {create.error.message} Your edits are retained. Refresh to
                  check whether the request was saved before retrying.
                </p>
              )}
              <Button
                dark
                variant="primary"
                disabled={create.isPending || reason.trim().length < 5}
                className="rounded-full border border-white/30 px-4 py-2"
              >
                {create.isPending
                  ? "Submitting…"
                  : "Submit erasure review request"}
              </Button>
            </form>
          )}
          {!items.length && !query.isError && (
            <p>No erasure requests have been recorded.</p>
          )}
          {items.map((item) => (
            <OwnRequest key={item.id} item={item} />
          ))}
          {query.isFetchNextPageError && (
            <p role="alert" className="workspace-state">
              Older erasure requests could not be loaded. Previously loaded
              history is retained.
            </p>
          )}
          {query.hasNextPage && (
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
              className="underline"
            >
              {query.isFetchNextPageError
                ? "Retry older erasure requests"
                : query.isFetchingNextPage
                  ? "Loading older erasure requests…"
                  : "Load older erasure requests"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
function OwnRequest({ item }: { item: ErasureRequest }) {
  const subject = useAccountSubject();
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const withdraw = useMutation({
    mutationFn: () =>
      accountRequest(
        `account/erasure-requests/${encodeURIComponent(item.id)}/withdraw`,
        erasureRequestSchema,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ revision: item.revision }),
        },
      ),
    onSuccess: () => {
      setConfirm(false);
      void client.invalidateQueries({
        queryKey: ["own-erasure-requests", subject],
      });
    },
  });
  return (
    <article
      aria-label="Erasure review request"
      className="space-y-2 rounded-lg border border-white/15 p-4"
    >
      <h3 className="font-semibold">{label(item.status)}</h3>
      <p className="whitespace-pre-wrap text-sm">{item.reason}</p>
      <p className="text-xs text-white/60">
        Submitted {new Date(item.createdAt).toLocaleString()}
      </p>
      {item.reviewNote && (
        <p className="whitespace-pre-wrap">Review: {item.reviewNote}</p>
      )}
      {item.status !== "WITHDRAWN" &&
        (confirm ? (
          <div className="flex flex-wrap gap-4">
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={withdraw.isPending}
              onClick={() => withdraw.mutate()}
              className="underline"
            >
              Confirm withdraw request
            </Button>
            <Button
              dark
              variant="secondary"
              type="button"
              disabled={withdraw.isPending}
              onClick={() => setConfirm(false)}
            >
              Keep request
            </Button>
          </div>
        ) : (
          <Button
            dark
            variant="secondary"
            type="button"
            className="underline"
            onClick={() => setConfirm(true)}
          >
            Withdraw request
          </Button>
        ))}
      {withdraw.isError && (
        <p role="alert" className="workspace-state">
          {withdraw.error.message}
        </p>
      )}
    </article>
  );
}
export { label as erasureStatusLabel };

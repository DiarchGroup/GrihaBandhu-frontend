"use client";
import { Button } from "@/components/ui/button";

import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  displayDate,
  franchiseHistorySchema,
  pagePath,
  workflowRequest,
} from "./api";
import { LoadMore } from "./ui";

export default function FranchiseReviewHistory({
  applicationId,
  name,
}: {
  applicationId: string;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="rounded-lg border border-white/15 p-3"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer">Private review history</summary>
      {open && (
        <ReviewHistoryRecords applicationId={applicationId} name={name} />
      )}
    </details>
  );
}
function ReviewHistoryRecords({
  applicationId,
  name,
}: {
  applicationId: string;
  name: string;
}) {
  const query = useInfiniteQuery({
    queryKey: ["franchise-review-history", applicationId],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      workflowRequest(
        pagePath(
          `franchise/reviews/${encodeURIComponent(applicationId)}/history`,
          pageParam,
        ),
        franchiseHistorySchema,
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    retry: false,
  });
  const events = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section
      aria-label={`Review history ${name}`}
      className="mt-4 space-y-4 feature-workspace"
    >
      <p className="text-sm text-white/65">
        Private history of staff review records. Qualification remains
        unverified; these events do not approve a franchise or deliver a
        customer message.
      </p>
      <Button
        dark
        variant="secondary"
        type="button"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
        className="underline"
      >
        Refresh review history
      </Button>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading review history…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : events.length === 0 ? (
        <p>No internal review changes have been recorded.</p>
      ) : null}
      {events.map((event) => (
        <article
          key={event.id}
          aria-label={`Review change ${event.id}`}
          className="space-y-3 rounded-lg border border-white/10 p-3"
        >
          <p className="text-sm">
            Recorded {displayDate(event.createdAt)} · Reviewer{" "}
            {event.actorUserId ?? "not recorded"}
          </p>
          {(
            [
              ["Previous review", event.before],
              ["Saved review", event.after],
            ] as const
          ).map(
            ([label, snapshot]) =>
              snapshot && (
                <section
                  key={label}
                  className="space-y-2 text-sm feature-workspace"
                >
                  <h4 className="font-semibold">
                    {label} ·{" "}
                    {snapshot.status?.replace(/_/g, " ") || "Not recorded"}
                    {snapshot.revision === undefined
                      ? ""
                      : ` · Revision ${snapshot.revision}`}
                  </h4>
                  <p className="whitespace-pre-wrap">
                    {snapshot.note || "No note recorded"}
                  </p>
                  {snapshot.qualification &&
                    Object.entries(snapshot.qualification)
                      .filter(([, value]) => value)
                      .map(([key, value]) => (
                        <p key={key} className="whitespace-pre-wrap">
                          <span className="text-white/60">
                            {key === "budgetRange"
                              ? "Reported budget"
                              : key === "operatorNotes"
                                ? "Internal qualification notes"
                                : key.charAt(0).toUpperCase() + key.slice(1)}
                            :{" "}
                          </span>
                          {value}
                        </p>
                      ))}
                </section>
              ),
          )}
        </article>
      ))}
      <LoadMore
        hasNext={!!query.hasNextPage}
        pending={query.isFetchingNextPage}
        onLoad={() => void query.fetchNextPage()}
      />
    </section>
  );
}

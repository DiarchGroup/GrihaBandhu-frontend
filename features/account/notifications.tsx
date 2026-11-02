"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import Link from "next/link";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAccountSubject } from "./account-scope";
import { accountRequest, inboxSchema, notificationSchema } from "./api";
export function UnreadBadge() {
  const subject = useAccountSubject();
  const query = useQuery({
    queryKey: ["notifications", subject],
    queryFn: () => accountRequest("notifications", inboxSchema),
    enabled: !!subject,
    staleTime: 30_000,
    retry: false,
  });
  return query.data?.unread ? (
    <span
      aria-label={`${query.data.unread} unread notifications`}
      className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white"
    >
      {query.data.unread > 99 ? "99+" : query.data.unread}
    </span>
  ) : null;
}
export default function NotificationInbox() {
  const subject = useAccountSubject();
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: ["notification-pages", subject],
    enabled: !!subject,
    initialPageParam: "",
    queryFn: ({ pageParam }) =>
      accountRequest(
        `notifications${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ""}`,
        inboxSchema,
      ),
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (id: string) =>
      accountRequest(
        `notifications/${encodeURIComponent(id)}/read`,
        notificationSchema,
        { method: "PATCH" },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["notifications", subject] });
      void client.invalidateQueries({
        queryKey: ["notification-pages", subject],
      });
    },
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  if (!subject)
    return <p className="workspace-state">Account access is unavailable.</p>;
  return (
    <section
      aria-label="Notification inbox"
      className="space-y-5 text-white feature-workspace"
    >
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Notifications</>}
      />
      <p className="text-sm text-white/65">
        Private in-app updates from document reviews and planner jobs. Email and
        SMS delivery are not enabled.
      </p>
      <div className="flex flex-wrap gap-4">
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="underline"
        >
          Refresh inbox
        </Button>
        <Link href="/account-preferences" className="underline">
          Notification and privacy preferences
        </Link>
      </div>
      {query.isPending ? (
        <p role="status" className="workspace-state">
          Loading notifications…
        </p>
      ) : query.isError ? (
        <p role="alert" className="workspace-state">
          {query.error.message}
        </p>
      ) : items.length === 0 ? (
        <p>Your inbox is empty.</p>
      ) : (
        items.map((item) => (
          <article
            key={item.id}
            aria-label={item.title}
            className="space-y-3 rounded-xl border border-white/15 bg-[#131211] p-4"
          >
            <h2 className="text-lg font-semibold">
              {item.title}
              {!item.read_at && " · Unread"}
            </h2>
            <p className="whitespace-pre-wrap text-sm">{item.body}</p>
            <div className="flex gap-4 text-sm">
              <Link className="underline" href={item.resource_path}>
                Open related project
              </Link>
              {!item.read_at && (
                <Button
                  dark
                  variant="secondary"
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate(item.id)}
                  className="underline"
                >
                  Mark as read
                </Button>
              )}
            </div>
          </article>
        ))
      )}
      {mutation.isError && (
        <p role="alert" className="workspace-state">
          {mutation.error.message}
        </p>
      )}
      {query.hasNextPage && (
        <Button
          dark
          variant="secondary"
          type="button"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
          className="rounded-full border border-white/20 px-4 py-2"
        >
          Load older notifications
        </Button>
      )}
    </section>
  );
}

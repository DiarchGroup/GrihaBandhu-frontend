"use client";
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
  if (!subject) return <p>Account access is unavailable.</p>;
  return (
    <section aria-label="Notification inbox" className="space-y-5 text-white">
      <h1 className="text-2xl font-semibold">Notifications</h1>
      <p className="text-sm text-white/65">
        Private in-app updates from document reviews and planner jobs. Email and
        SMS delivery are not enabled.
      </p>
      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="underline"
        >
          Refresh inbox
        </button>
        <Link href="/account-preferences" className="underline">
          Notification and privacy preferences
        </Link>
      </div>
      {query.isPending ? (
        <p role="status">Loading notifications…</p>
      ) : query.isError ? (
        <p role="alert">{query.error.message}</p>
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
                <button
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate(item.id)}
                  className="underline"
                >
                  Mark as read
                </button>
              )}
            </div>
          </article>
        ))
      )}
      {mutation.isError && <p role="alert">{mutation.error.message}</p>}
      {query.hasNextPage && (
        <button
          type="button"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
          className="rounded-full border border-white/20 px-4 py-2"
        >
          Load older notifications
        </button>
      )}
    </section>
  );
}

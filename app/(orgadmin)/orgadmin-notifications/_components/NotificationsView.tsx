"use client";

import { useMemo, useState } from "react";
import { Eye, Plus } from "lucide-react";
import CreateNotificationModal, { type NewNotification } from "./CreateNotificationModal";
import ViewNotificationModal from "./ViewNotificationModal";
import {
  SEED_NOTIFICATIONS, formatSentOn, recipientLabel,
  type NotificationRow, type Priority,
} from "./notifications-data";

export default function NotificationsView({ sentBy }: { sentBy: string }) {
  const [rows, setRows] = useState<NotificationRow[]>(SEED_NOTIFICATIONS);
  const [createOpen, setCreateOpen] = useState(false);
  // Held by id, not as a row snapshot, so the open dialog reflects the read flag
  // the moment it flips.
  const [viewingId, setViewingId] = useState<string | null>(null);

  // Newest first, so a just-sent notification lands at the top of the history.
  const ordered = useMemo(
    () => [...rows].sort((a, b) => b.sentOn.localeCompare(a.sentOn)),
    [rows],
  );

  const viewing = useMemo(
    () => rows.find((r) => r.id === viewingId) ?? null,
    [rows, viewingId],
  );

  // Local-only until a notifications API exists — the row is timestamped here
  // rather than in the seed module so it reflects when it was actually sent.
  // Authored by this admin, so it starts read.
  const handleCreate = (n: NewNotification) => {
    setRows((prev) => [
      {
        id: `local-${prev.length + 1}-${new Date().toISOString()}`,
        // The form collects an audience, not a title, so the recipient label
        // titles the row.
        title: recipientLabel(n.recipients),
        message: n.message,
        priority: (n.priority || "medium") as Priority,
        recipients: n.recipients,
        sentBy,
        sentOn: new Date().toISOString(),
        read: true,
      },
      ...prev,
    ]);
  };

  const markRead = (id: string) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, read: true } : r)));

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Notification
        </h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-5 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 cursor-pointer"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Create notification
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Notification history</h2>
        </header>

        {/* Height follows the data, capped so long lists scroll internally. */}
        <div className="no-scrollbar max-h-[460px] min-h-[280px] overflow-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Title</Th>
                <Th>Message preview</Th>
                <Th>Sent by</Th>
                <Th>Sent on</Th>
                <Th className="rounded-r-xl pr-5">Action</Th>
              </tr>
            </thead>
            <tbody>
              {ordered.length === 0 ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  No notifications sent yet.
                </td></tr>
              ) : (
                ordered.map((n, i) => (
                  <NotificationRowView key={n.id} n={n} index={i} onView={() => setViewingId(n.id)} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <CreateNotificationModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <ViewNotificationModal
        notification={viewing}
        onClose={() => setViewingId(null)}
        onMarkRead={markRead}
      />
    </div>
  );
}

function NotificationRowView({
  n, index, onView,
}: { n: NotificationRow; index: number; onView: () => void }) {
  // Zebra stripe on cells: border-separate won't paint a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  const { date, time } = formatSentOn(n.sentOn);

  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        <span className="flex items-center gap-2">
          {/* Unread marker — mirrors the navbar bell's dot. */}
          {!n.read && (
            <span
              aria-label="Unread"
              className="size-1.5 shrink-0 rounded-full bg-[#EF4444]"
            />
          )}
          <span className={n.read ? "font-medium text-white/70" : "font-semibold text-white!"}>
            {n.title}
          </span>
        </span>
      </Td>
      <Td className={`${cell} text-white/70`}>
        <span className="block max-w-[380px] truncate" title={n.message}>{n.message}</span>
      </Td>
      <Td className={`${cell} whitespace-nowrap text-white/70`}>{n.sentBy}</Td>
      <Td className={`${cell} whitespace-nowrap`}>
        <span className="block font-semibold text-white!">{date}</span>
        <span className="block text-[11.5px] text-white/45">{time}</span>
      </Td>
      <Td className={`${cell} pr-5`}>
        <button
          type="button"
          onClick={onView}
          aria-label={`View ${n.title}`}
          className="grid size-8 place-items-center rounded-full border border-[#6366F1]/40 bg-[#6366F1]/15 text-[#818CF8] transition-colors hover:bg-[#6366F1]/25 hover:text-white cursor-pointer"
        >
          <Eye className="size-[15px]" />
        </button>
      </Td>
    </tr>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-4 align-middle ${className}`}>{children}</td>;
}

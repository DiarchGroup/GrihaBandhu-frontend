"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, CalendarClock, CheckCheck, Send, Users, XCircle } from "lucide-react";
import {
  formatSentOnLong, recipientLabel, type NotificationRow,
} from "./notifications-data";

export default function ViewNotificationModal({
  notification, onClose, onMarkRead,
}: {
  notification: NotificationRow | null;
  onClose: () => void;
  onMarkRead: (id: string) => void;
}) {
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const open = notification !== null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!notification || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={`Notification: ${notification.title}`}
    >
      <div className="relative w-full max-w-[660px] overflow-hidden rounded-3xl bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-[#C9A24D]/25 animate-[fadeIn_0.15s_ease-out]">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/45 to-transparent" />

        {/* Title bar — divider runs full width, so it sits outside the body padding. */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold leading-none text-white!">
            View Notification
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-7 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] cursor-pointer"
          >
            <XCircle className="size-[18px]" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-5 py-5">
          {/* Bell tile beside the title; centred now that nothing sits under it. */}
          <div className="flex items-center gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-[#E5C158] ring-1 ring-white/10">
              <Bell className="size-[19px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-[Canela,serif] text-[19px] font-bold leading-tight text-white!">
                {notification.title}
              </h3>
            </div>
            {notification.read && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#22C55E]/35 bg-[#22C55E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#22C55E]">
                <CheckCheck className="size-3.5" strokeWidth={2.5} /> Read
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="text-[12.5px] font-medium text-white/70">Message</p>
            {/* Fixed min-height so a one-line message keeps the mockup's panel
                proportions; long text grows it and wraps. */}
            <div className="min-h-[112px] rounded-2xl border border-white/[0.07] bg-[#131211] px-4 py-3.5">
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-white/80">
                {notification.message}
              </p>
            </div>
          </div>

          {/* Three tiles: two-up on small screens leaves one orphaned, so go
              three-across once there's room. */}
          <div className="grid gap-3.5 sm:grid-cols-3">
            <MetaTile
              icon={<Users className="size-[17px]" strokeWidth={1.75} />}
              label="Recipients"
              value={recipientLabel(notification.recipients)}
            />
            <MetaTile
              icon={<Send className="size-[17px]" strokeWidth={1.75} />}
              label="Sent By"
              value={notification.sentBy}
            />
            <MetaTile
              icon={<CalendarClock className="size-[17px]" strokeWidth={1.75} />}
              label="Sent On"
              value={formatSentOnLong(notification.sentOn)}
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => { onMarkRead(notification.id); onClose(); }}
              disabled={notification.read}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#C9A24D]/35 bg-[#C9A24D]/10 px-5 text-[13px] font-bold text-[#E5C158] transition-colors hover:bg-[#C9A24D]/18 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <CheckCheck className="size-4" strokeWidth={2.5} />
              {notification.read ? "Already read" : "Mark as read"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function MetaTile({
  icon, label, value,
}: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#131211] px-3.5 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-[#C9A24D] ring-1 ring-white/[0.08]">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] text-white/50">{label}</p>
        <p className="truncate text-[13px] font-semibold text-white!" title={value}>{value}</p>
      </div>
    </div>
  );
}

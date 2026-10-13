export type Priority = "high" | "medium" | "low";

export type NotificationRow = {
  id: string;
  title: string;
  message: string;
  priority: Priority;
  recipients: string; // RECIPIENT_OPTIONS value
  sentBy: string;
  sentOn: string; // ISO - formatted at render, not at creation
  read: boolean;
};

export const PRIORITY_OPTIONS = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
] as const;

// Audience choices. Roles rather than individuals: a real recipient picker needs
// a notifications API to resolve members against, so this stays a fixed list.
export const RECIPIENT_OPTIONS = [
  { value: "all", label: "All team members" },
  { value: "admins", label: "All admins" },
  { value: "managers", label: "All managers" },
  { value: "members", label: "All members" },
] as const;

export function recipientLabel(value: string): string {
  return RECIPIENT_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

// Priority is still authored and stored, but no longer surfaced in the table or
// the detail dialog — so there's no display style map.

// Stands in for GET /notifications until that endpoint lands.
export const SEED_NOTIFICATIONS: NotificationRow[] = [
  {
    id: "seed-1",
    title: "Site Inspection Reminder",
    message: "Site inspection scheduled for Project Greenfield on 25 May 2024.",
    priority: "high",
    recipients: "all",
    sentBy: "Sankalp Jha",
    sentOn: "2026-05-20T16:15:00",
    read: false,
  },
  {
    id: "seed-2",
    title: "Site Inspection Reminder",
    message: "Site inspection scheduled for Project Greenfield on 25 May 2024.",
    priority: "medium",
    recipients: "managers",
    sentBy: "Sankalp Jha",
    sentOn: "2026-05-20T16:15:00",
    read: false,
  },
];

// "20 May 2026" over "04:15 PM" — the two lines the history table stacks.
export function formatSentOn(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "-", time: "" };
  return {
    date: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }),
  };
}

// "20 May 2026, 04:15 PM" — one line, for the detail dialog's Sent On tile.
export function formatSentOnLong(iso: string): string {
  const { date, time } = formatSentOn(iso);
  return time ? `${date}, ${time}` : date;
}

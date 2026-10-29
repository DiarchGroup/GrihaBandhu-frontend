import NotificationsView from "./_components/NotificationsView";

export const dynamic = "force-dynamic";

// The organization layout guards access; the inbox itself is caller-private.
export default function AdminNotificationsPage() {
  return <NotificationsView />;
}

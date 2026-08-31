import { getAuthenticatedUser } from "@/lib/server/auth";
import NotificationsView from "./_components/NotificationsView";

export const dynamic = "force-dynamic";

// Notifications live in client state until a notifications API exists; the
// author's name comes from the session so new rows aren't attributed to a
// placeholder. The layout already guards admin access.
export default async function AdminNotificationsPage() {
  const user = await getAuthenticatedUser();
  return <NotificationsView sentBy={user?.name ?? "Admin"} />;
}

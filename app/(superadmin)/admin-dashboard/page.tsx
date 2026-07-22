import { getAuthenticatedUser } from "@/lib/server/auth";
import SuperAdminDashboard from "./_components/SuperAdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getAuthenticatedUser();
  return <SuperAdminDashboard adminName={user?.name ?? "Admin"} />;
}

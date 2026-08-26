import { getAuthenticatedUser } from "@/lib/server/auth";
import SupervisorDashboard from "./_components/SupervisorDashboard";

export const dynamic = "force-dynamic";

export default async function SupervisorDashboardPage() {
  const user = await getAuthenticatedUser();
  return <SupervisorDashboard supervisorName={user?.name ?? "Site Supervisor"} />;
}

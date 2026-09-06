import { getAuthenticatedUser } from "@/lib/server/auth";
import PMDashboard from "./_components/PMDashboard";

export const dynamic = "force-dynamic";

export default async function PMDashboardPage() {
  const user = await getAuthenticatedUser();
  return <PMDashboard managerName={user?.name ?? "Project Manager"} />;
}

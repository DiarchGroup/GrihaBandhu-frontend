import { getAuthenticatedUser } from "@/lib/server/auth";
import EngineerDashboard from "./_components/EngineerDashboard";

export const dynamic = "force-dynamic";

export default async function EngineerDashboardPage() {
  const user = await getAuthenticatedUser();
  return <EngineerDashboard engineerName={user?.name ?? "Engineer"} />;
}

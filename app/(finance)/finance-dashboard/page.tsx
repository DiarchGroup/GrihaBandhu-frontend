import { getAuthenticatedUser } from "@/lib/server/auth";
import FinanceDashboard from "./_components/FinanceDashboard";

export const dynamic = "force-dynamic";

export default async function FinanceDashboardPage() {
  const user = await getAuthenticatedUser();
  return <FinanceDashboard userName={user?.name ?? "Finance User"} />;
}

import { getAuthenticatedUser } from "@/lib/server/auth";
import DesignDashboard from "./_components/DesignDashboard";

export const dynamic = "force-dynamic";

export default async function DesignDashboardPage() {
  const user = await getAuthenticatedUser();
  return <DesignDashboard designerName={user?.name ?? "Architect"} />;
}

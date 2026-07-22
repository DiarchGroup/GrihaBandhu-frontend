import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { getRoleFromUser } from "@/lib/roles";
import OwnerDashboard from "./_components/OwnerDashboard";

export const dynamic = "force-dynamic";

// Role-based dashboard resolver. Auth itself is enforced by the (portal)
// layout, so `user` is non-null here.
//   superadmin      → separate (superadmin) section
//   project_manager → portal dashboard (scoped to assigned projects)
//   customer        → portal dashboard (their own project)
export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  const role = getRoleFromUser(user);

  if (role === "superadmin") {
    redirect("/admin-dashboard");
  }

  // Project managers and customers both use the portal dashboard for now.
  // `role` is passed through so the view can scope/adapt (PM: assigned
  // projects; customer: own project).
  return <OwnerDashboard role={role} />;
}

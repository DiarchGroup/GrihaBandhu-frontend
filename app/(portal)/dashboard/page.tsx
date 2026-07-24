import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { getRoleFromUser, isAdminUser } from "@/lib/roles";
import OwnerDashboard from "./_components/OwnerDashboard";

export const dynamic = "force-dynamic";

// Role-based dashboard resolver. Auth itself is enforced by the (portal)
// layout, so `user` is non-null here. Roles are the raw org-role strings from
// /auth/me (e.g. "admin", "member"), plus "superadmin" for platform admins.
//   superadmin / admin → (superadmin) section
//   member (etc.)      → portal dashboard (their own project)
export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  const role = getRoleFromUser(user);

  // Admin-section roles (superadmin + org admins) belong in the admin section.
  if (isAdminUser(user)) {
    redirect("/admin-dashboard");
  }

  return <OwnerDashboard role={role} />;
}

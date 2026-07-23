import { getAuthenticatedUser } from "@/lib/server/auth";
import { isSuperAdminUser } from "@/lib/roles";
import WorkInProgress from "../_components/WorkInProgress";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  // Superadmin: platform-wide team view is still being built. Org-admins see
  // the existing team page.
  const user = await getAuthenticatedUser();
  if (isSuperAdminUser(user)) return <WorkInProgress title="Team" />;

  return (
    <div className="flex flex-1 flex-col gap-2">
      <h1 className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight">
        Team
      </h1>
      <p className="text-sm text-[#6B7280] leading-relaxed">
        Manage platform members, roles, and invitations. Add project managers,
        assign access, and review who can reach each organization.
      </p>
    </div>
  );
}

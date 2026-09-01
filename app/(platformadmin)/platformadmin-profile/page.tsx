import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { fullAccess } from "@/lib/permissions";
import ProfileView from "@/components/profile/ProfileView";
import PermissionsSection from "@/components/profile/PermissionsSection";

export const dynamic = "force-dynamic";

// The role shown is this section's own, not getRoleFromUser(), which reads the
// org role — "member" for every project-role holder.
export default async function PlatformAdminProfilePage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);

  // A platform admin belongs to no single org — they operate across all of
  // them — so say that instead of leaving the field looking unfilled.
  const org = orgName === "—" ? "All organizations" : orgName;
  const access = fullAccess({ platformAdmin: true });

  return (
    <div className="flex flex-1 flex-col gap-5">
      <ProfileView
        name={user?.name ?? ""}
        email={user?.email ?? ""}
        phone={user?.phone ?? ""}
        role="Platform Admin"
        orgName={org}
        fallbackInitials="PA"
      />
      <PermissionsSection access={access} scope="every organization" />
    </div>
  );
}

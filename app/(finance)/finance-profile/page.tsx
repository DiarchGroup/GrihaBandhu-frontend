import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { loadProfilePermissions } from "@/lib/server/profile-permissions";
import ProfileView from "@/components/profile/ProfileView";
import PermissionsSection from "@/components/profile/PermissionsSection";

export const dynamic = "force-dynamic";

export default async function FinanceProfilePage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);
  const { access, projectName } = await loadProfilePermissions();

  return (
    <div className="flex flex-1 flex-col gap-5">
      <ProfileView
        name={user?.name ?? ""}
        email={user?.email ?? ""}
        phone={user?.phone ?? ""}
        role="Finance User"
        orgName={orgName === "-" ? "" : orgName}
        fallbackInitials="FU"
      />
      <PermissionsSection access={access} scope={projectName} />
    </div>
  );
}

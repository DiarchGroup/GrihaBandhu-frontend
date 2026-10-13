import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { getRoleFromUser } from "@/lib/roles";
import { fullAccess } from "@/lib/permissions";
import ProfileView from "@/components/profile/ProfileView";
import PermissionsSection from "@/components/profile/PermissionsSection";

export const dynamic = "force-dynamic";

// Org roles come from the session; ProfileView title-cases the wire value.
export default async function AdminProfilePage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);

  const org = orgName === "-" ? "" : orgName;
  // An org admin administers the organization rather than being assigned to
  // projects, so /projects/mine is empty. Their access is org-wide.
  const access = fullAccess({ organizationId: user?.organizationId ?? null });

  return (
    <div className="flex flex-1 flex-col gap-5">
      <ProfileView
        name={user?.name ?? ""}
        email={user?.email ?? ""}
        phone={user?.phone ?? ""}
        role={getRoleFromUser(user)}
        orgName={org}
        fallbackInitials="AD"
      />
      <PermissionsSection access={access} scope={org || "your organization"} />
    </div>
  );
}

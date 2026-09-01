import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { loadProfilePermissions } from "@/lib/server/profile-permissions";
import ProfileView from "@/components/profile/ProfileView";
import PermissionsSection from "@/components/profile/PermissionsSection";

export const dynamic = "force-dynamic";

// The role shown is this section's own, not getRoleFromUser(), which reads the
// org role — "member" for every project-role holder.
export default async function SiteSupervisorProfilePage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);
  // Permissions are per-project; this resolves the caller's current project.
  const { access, projectName } = await loadProfilePermissions();

  return (
    <div className="flex flex-1 flex-col gap-5">
      <ProfileView
        name={user?.name ?? ""}
        email={user?.email ?? ""}
        phone={user?.phone ?? ""}
        role="Site Supervisor"
        orgName={orgName === "—" ? "" : orgName}
        fallbackInitials="SS"
      />
      <PermissionsSection access={access} scope={projectName} />
    </div>
  );
}

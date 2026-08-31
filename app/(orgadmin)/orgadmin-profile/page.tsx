import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import { getRoleFromUser } from "@/lib/roles";
import ProfileView from "./_components/ProfileView";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);

  return (
    <ProfileView
      name={user?.name ?? ""}
      email={user?.email ?? ""}
      phone={user?.phone ?? ""}
      role={getRoleFromUser(user)}
      location={orgName === "—" ? "" : orgName}
    />
  );
}

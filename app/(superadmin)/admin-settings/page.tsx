import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveOrgName } from "@/lib/server/org-name";
import SettingsView from "./_components/SettingsView";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await getAuthenticatedUser();
  const orgName = await resolveOrgName(user?.organizationId);

  return (
    <SettingsView
      fullName={user?.name ?? ""}
      email={user?.email ?? ""}
      phone={user?.phone ?? ""}
      orgName={orgName === "—" ? "" : orgName}
    />
  );
}

import { getAuthenticatedUser } from "@/lib/server/auth";
import { fetchOrganizationsWithCounts } from "@/lib/server/organizations";
import OrganizationsTable from "./_components/OrganizationsTable";

export const dynamic = "force-dynamic";

// The platform-admin section's only page: every organization on the platform,
// from GET /api/v1/organizations, with per-org project counts. The layout
// already proved the caller is a platform admin, so a `forbidden` here means
// the backend disagreed.
export default async function PlatformOverviewPage() {
  const [user, result] = await Promise.all([
    getAuthenticatedUser(),
    fetchOrganizationsWithCounts(),
  ]);

  return (
    <OrganizationsTable
      adminName={user?.name ?? "Platform Admin"}
      organizations={result.ok ? result.organizations : []}
      failure={result.ok ? null : result.reason}
    />
  );
}

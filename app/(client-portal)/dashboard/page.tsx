import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveProjectId } from "@/lib/server/current-project";
import { loadProjectContext } from "@/lib/server/project-access";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import NoProjectAvailable from "@/components/dashboard/NoProjectAvailable";
import NoProjectAccess from "@/components/dashboard/NoProjectAccess";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import OwnerDashboard from "./_components/OwnerDashboard";

export const dynamic = "force-dynamic";

// Dashboard entry. There is no role-name branching here: the caller's effective
// permissions on THIS project (GET /projects/:id/me) decide what renders, so
// every role — owner, PM, contractor, admin — takes the same path.
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, params] = await Promise.all([
    getAuthenticatedUser(),
    searchParams,
  ]);
  if (!user) return <ExternalRedirect loginRedirect />;

  const projectId = await resolveProjectId(params);

  // No project on the session at all — a different state from "no access".
  if (!projectId) return <NoProjectAvailable userName={user.name} />;

  const result = await loadProjectContext(projectId);

  if (!result.ok) {
    // 401 anywhere → the session is gone; bounce to login.
    if (result.failure === "unauthenticated") return <ExternalRedirect loginRedirect />;
    // 403/404 on the project itself → project isn't valid for this user. Show empty project dashboard state.
    return <NoProjectAvailable userName={user.name} />;
  }

  const { access, project } = result.data;

  return (
    <ProjectAccessProvider projectId={projectId} access={access} project={project}>
      <OwnerDashboard projectId={projectId} project={project} />
    </ProjectAccessProvider>
  );
}

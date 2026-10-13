import { getAuthenticatedUser } from "@/lib/server/auth";
import { loadProjectContext } from "@/lib/server/project-access";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import SiteLogForm from "@/features/site-logs/site-log-form";
import { PERMISSIONS, hasPermission } from "@/lib/permissions";
import NoProjectAccess from "@/components/dashboard/NoProjectAccess";
import ProjectDetailLoader from "../../../(orgadmin)/orgadmin-projects/_components/ProjectDetailLoader";

export const dynamic = "force-dynamic";

// Shared with the admin section; the backend gates what a supervisor can do on
// it — the tabs read the same permissions this page provides.
//
// Access is resolved for the project in the route, not the session's default
// project: a supervisor on site B opening site A must be gated on A. The
// layout's isSiteSupervisor() only proves they supervise *some* site.
export default async function SupervisorSiteDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const [user, { projectId }] = await Promise.all([getAuthenticatedUser(), params]);
  if (!user) return <ExternalRedirect loginRedirect />;

  const result = await loadProjectContext(projectId);

  if (!result.ok) {
    if (result.failure === "unauthenticated") return <ExternalRedirect loginRedirect />;
    return <NoProjectAccess projectId={projectId} reason={result.failure} />;
  }

  return (
    <ProjectAccessProvider projectId={projectId} access={result.data.access}>
      {/* Posting is the supervisor's main job here, so it sits above the
          detail tabs. The backend enforces log:create; this only hides the form. */}
      {hasPermission(result.data.access, PERMISSIONS.logCreate) && (
        <div className="mx-auto mb-6 w-full max-w-xl">
          <SiteLogForm projectId={projectId} />
        </div>
      )}
      <ProjectDetailLoader projectId={projectId} backHref="/sitesv-sites" />
    </ProjectAccessProvider>
  );
}

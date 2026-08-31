import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdmin } from "@/lib/server/platform-admin";
import { resolveProjectId } from "@/lib/server/current-project";
import { fetchProjectAccess } from "@/lib/server/project-access";
import { EMPTY_PROJECT_ACCESS } from "@/lib/permissions";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import DashboardNavbar from "@/components/layout/Dashboard-navbar";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

// The (client-portal) section resolves the caller's effective permissions on their
// current project once, here, and provides them to every child. Sections gate on
// those permissions rather than on a role name, so no per-role branching is
// needed anywhere below. Callers with no project (or whose /me call is refused)
// get an empty permission set and see only ungated surfaces.
export default async function PortalLayout({ children }: { children: ReactNode }) {
  // /auth/me and /projects/mine both need only the request cookies, so run them
  // together rather than paying two serial round-trips to a remote backend.
  const userPromise = getAuthenticatedUser();
  const projectIdPromise = resolveProjectId();
  // Settle both before branching: an unawaited rejection would surface as an
  // unhandled promise when the user check short-circuits below.
  const [user, projectId] = await Promise.all([userPromise, projectIdPromise]);

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // The platform admin has no project of their own, so the portal can only ever
  // show them "No Project Available". Their section is the org list instead.
  if (await isPlatformAdmin()) {
    redirect("/platformadmin-overview");
  }

  const result = projectId ? await fetchProjectAccess(projectId) : null;

  // A 401 here means the session died between the /me above and this call.
  if (result && !result.ok && result.failure === "unauthenticated") {
    return <ExternalRedirect loginRedirect />;
  }

  const access = result?.ok ? result.data : EMPTY_PROJECT_ACCESS;

  return (
    <ProjectAccessProvider projectId={projectId} access={access}>
      <div className="flex flex-col h-screen bg-[var(--lux-paper)] text-[var(--lux-ink)] font-sans overflow-hidden dashboard-portal">
        <SessionSync />
        <DashboardNavbar user={user} />
        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="flex min-h-full flex-col w-full max-w-full px-4 sm:px-8 pt-6 pb-12">
            {children}
          </div>
        </main>
      </div>
    </ProjectAccessProvider>
  );
}

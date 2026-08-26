import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdmin } from "@/lib/server/platform-admin";
import { isProjectManager } from "@/lib/server/pm-access";
import { isSiteSupervisor } from "@/lib/server/supervisor-access";
import { resolveProjectId } from "@/lib/server/current-project";
import { fetchProjectAccess } from "@/lib/server/project-access";
import { EMPTY_PROJECT_ACCESS } from "@/lib/permissions";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import DashboardNavbar from "@/components/layout/Dashboard-navbar";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

// Roles that belong elsewhere, and where to send them.
const OTHER_SECTIONS: ReadonlyArray<[() => Promise<boolean>, string]> = [
  [isPlatformAdmin, "/platformadmin-overview"],
  [isProjectManager, "/pm-dashboard"],
  [isSiteSupervisor, "/sitesv-dashboard"],
];

// This is the customer portal. Every other role has its own section, so the
// guards below send them there; the children then gate on permissions rather
// than role names.
export default async function PortalLayout({ children }: { children: ReactNode }) {
  // Both need only the request cookies, so run them together rather than paying
  // two serial round-trips. Settled before branching: an unawaited rejection
  // would surface as an unhandled promise when the user check short-circuits.
  const [user, projectId] = await Promise.all([
    getAuthenticatedUser(),
    resolveProjectId(),
  ]);

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Widest-first, matching resolveHomeRoute: someone holding several roles
  // lands in the widest. Each check is a backend call, so stop at the first hit.
  for (const [isRole, section] of OTHER_SECTIONS) {
    if (await isRole()) redirect(section);
  }

  const result = projectId ? await fetchProjectAccess(projectId) : null;

  // A 401 here means the session died between the /me above and this call.
  if (result && !result.ok && result.failure === "unauthenticated") {
    return <ExternalRedirect loginRedirect />;
  }

  // No project, or /me refused: no permissions, so only ungated surfaces show.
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

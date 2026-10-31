import { AccountScopeProvider } from "@/features/account/account-scope";
import { ReactNode, Suspense } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAuthenticatedUser, type SessionUser } from "@/lib/server/auth";
import { isPlatformAdmin } from "@/lib/server/platform-admin";
import { isProjectManager } from "@/lib/server/pm-access";
import { isSiteSupervisor } from "@/lib/server/supervisor-access";
import { isArchitectDesigner } from "@/lib/server/architect-access";
import { isEngineerConsultant } from "@/lib/server/engineer-access";
import { resolveProjectId } from "@/lib/server/current-project";
import {
  fetchProjectAccess,
  loadProjectContext,
} from "@/lib/server/project-access";
import { EMPTY_PROJECT_ACCESS } from "@/lib/permissions";
import { isOrgAdminUser } from "@/lib/roles";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import DashboardNavbar from "@/components/layout/Dashboard-navbar";
import SessionSync from "@/components/auth/SessionSync";
import UserJourneyTracker from "@/components/analytics/UserJourneyTracker";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import NavlinksTourStack from "@/components/dashboard/NavlinksTourStack";
import ProjectActiveGuard from "@/components/dashboard/ProjectActiveGuard";

export const dynamic = "force-dynamic";

// Roles that belong elsewhere, and where to send them. Order matches
// resolveHomeRoute: each role also satisfies the checks after it, so someone
// holding several lands in the widest section.
const OTHER_SECTIONS: ReadonlyArray<
  [(user: SessionUser) => boolean | Promise<boolean>, string]
> = [
  [() => isPlatformAdmin(), "/platformadmin-overview"],
  [(user) => isOrgAdminUser(user), "/orgadmin-dashboard"],
  [() => isProjectManager(), "/pm-dashboard"],
  [() => isSiteSupervisor(), "/sitesv-dashboard"],
  [() => isArchitectDesigner(), "/design-dashboard"],
  [() => isEngineerConsultant(), "/engg-dashboard"],
];

// This is the customer portal. Every other role has its own section, so the
// guards below send them there; the children then gate on permissions rather
// than role names.
export default async function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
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

  // Stop at the first hit: the project-role checks each cost a backend call.
  for (const [isRole, section] of OTHER_SECTIONS) {
    if (await isRole(user)) redirect(section);
  }

  const contextResult = projectId ? await loadProjectContext(projectId) : null;

  // A 401 here means the session died between the /me above and this call.
  if (
    contextResult &&
    !contextResult.ok &&
    contextResult.failure === "unauthenticated"
  ) {
    return <ExternalRedirect loginRedirect />;
  }

  // If user has no access to this project, redirect to the landing page.
  if (
    contextResult &&
    !contextResult.ok &&
    (contextResult.failure === "forbidden" ||
      contextResult.failure === "not-found")
  ) {
    redirect("/?from=logo");
  }

  // No project, or /me refused: no permissions, so only ungated surfaces show.
  const access = contextResult?.ok
    ? contextResult.data.access
    : EMPTY_PROJECT_ACCESS;

  return (
    <AccountScopeProvider userId={user.id} organizationId={user.organizationId}>
      <ProjectAccessProvider projectId={projectId} access={access}>
        <div className="flex flex-col h-screen bg-[var(--lux-paper)] text-[var(--lux-ink)] font-sans overflow-hidden dashboard-portal">
          <SessionSync />
          <UserJourneyTracker
            projectId={projectId ?? undefined}
            organizationId={user.organizationId ?? undefined}
          />
          <DashboardNavbar user={user} />
          <Suspense fallback={null}>
            <NavlinksTourStack projectId={projectId} />
          </Suspense>
          <ProjectActiveGuard projectId={projectId} />
          <main className="flex-1 min-h-0 overflow-y-auto">
            <div className="flex min-h-full flex-col w-full max-w-full px-4 sm:px-8 pt-6 pb-12">
              {children}
            </div>
          </main>
        </div>
      </ProjectAccessProvider>
    </AccountScopeProvider>
  );
}

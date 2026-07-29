import { ReactNode } from "react";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { PortalSidebar } from "@/components/layout/Dashboard-sidebar";
import DashboardNavbar from "@/components/layout/Dashboard-navbar";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

// The (portal) section is for regular (non-admin) users. The super-admin is
// redirected from /dashboard to the separate (superadmin) section (see
// (portal)/dashboard/page.tsx). Both sections share the same DashboardNavbar;
// the admin's organization scope selector lives on the admin dashboard page
// itself (inside ScopeProvider), not in the navbar.
export default async function PortalLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    // Not signed in — hand off to the backend's WorkOS login entrypoint on the
    // same origin (proxied to the backend via next.config.ts rewrites). It's a
    // proxied external endpoint, not an RSC route, so navigate the browser
    // directly rather than server-redirect (see ExternalRedirect).
    return <ExternalRedirect to="/api/v1/auth/login" preserveReturnTo />;
  }

  return (
    <div className="portal-shell flex h-screen bg-[#F8F6FB] font-sans overflow-hidden dashboard-portal">
      <SessionSync />
      <PortalSidebar user={user} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <DashboardNavbar user={user} />
        <main className="portal-main flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 max-w-[1400px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

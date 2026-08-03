import { ReactNode } from "react";
import { getAuthenticatedUser } from "@/lib/server/auth";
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
    return <ExternalRedirect loginRedirect />;
  }

  return (
    <div className="flex flex-col h-screen bg-[var(--lux-paper)] text-[var(--lux-ink)] font-sans overflow-hidden dashboard-portal">
      <SessionSync />
      <DashboardNavbar user={user} />
      <main className="flex-1 min-h-0 overflow-y-auto">
        <div className="flex min-h-full flex-col w-full max-w-full px-4 sm:px-8 pt-6 pb-12">
          {children}
        </div>
      </main>
    </div>
  );
}

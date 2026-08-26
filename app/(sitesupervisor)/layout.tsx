import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { isSiteSupervisor } from "@/lib/server/supervisor-access";
import AdminDashboardNavbar from "@/components/layout/Admin-Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import { isOrgAdminUser } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function SiteSupervisorLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Admins have their own section.
  if (isOrgAdminUser(user)) {
    redirect("/orgadmin-dashboard");
  }

  // Supervisor is a project role, not an org role — backend lookup, not a
  // session check. Anyone else is a customer → portal.
  if (!(await isSiteSupervisor())) {
    redirect("/dashboard");
  }

  return (
    <ScopeProvider>
      {/* no scroll container — the document scrolls so the navbar's sticky top-0 works */}
      <div className="flex flex-col min-h-screen bg-black text-white font-sans dashboard-portal">
        <SessionSync />
        {/* Admin navbar, sitesupervisor variant. */}
        <AdminDashboardNavbar user={user} variant="sitesupervisor" />
        <main className="flex-1 bg-black">
          <div className="flex min-h-full flex-col w-full max-w-full px-3 sm:px-6 lg:px-8 pt-4 pb-12 bg-black">
            {children}
          </div>
        </main>
      </div>
    </ScopeProvider>
  );
}

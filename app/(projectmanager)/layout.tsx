import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { isProjectManager } from "@/lib/server/pm-access";
import AdminDashboardNavbar from "@/components/layout/Admin-Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import { isAdminUser } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function ProjectManagerLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Admins have their own section; sending them here would strip capabilities.
  if (isAdminUser(user)) {
    redirect("/admin-dashboard");
  }

  // PM is a project role, not an org role, so this is a backend lookup rather
  // than a check on the session. Anyone else is a customer → portal.
  if (!(await isProjectManager())) {
    redirect("/dashboard");
  }

  return (
    <ScopeProvider>
      {/* no overflow clipping/scroll container here — the document scrolls so the navbar's sticky top-0 works */}
      <div className="flex flex-col min-h-screen bg-black text-white font-sans dashboard-portal">
        <SessionSync />
        {/* Same navbar as the admin section, in its project-manager variant. */}
        <AdminDashboardNavbar user={user} variant="pm" />
        <main className="flex-1 bg-black">
          <div className="flex min-h-full flex-col w-full max-w-full px-3 sm:px-6 lg:px-8 pt-4 pb-12 bg-black">
            {children}
          </div>
        </main>
      </div>
    </ScopeProvider>
  );
}

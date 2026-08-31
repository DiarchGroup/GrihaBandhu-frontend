import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import AdminDashboardNavbar from "@/components/layout/Admin-Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import { isOrgAdminUser } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function OrgAdminLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  if (!isOrgAdminUser(user)) {
    redirect("/dashboard");
  }

  return (
  <ScopeProvider>
    {/* no overflow clipping/scroll container here — the document scrolls so the navbar's sticky top-0 works */}
    <div className="flex flex-col min-h-screen bg-black text-white font-sans dashboard-portal">
      <SessionSync />
      <AdminDashboardNavbar user={user} />
      <main className="flex-1 bg-black">
        <div className="flex min-h-full flex-col w-full max-w-full px-3 sm:px-6 lg:px-8 pt-4 pb-12 bg-black">
          {children}
        </div>
      </main>
    </div>
  </ScopeProvider>
  );
}

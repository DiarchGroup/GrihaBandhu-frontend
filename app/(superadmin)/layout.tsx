import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { AdminSidebar } from "@/components/layout/Admin-Dashboard-sidebar";
import DashboardNavbar from "@/components/layout/Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import { isAdminUser } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function SuperadminLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect to="/api/v1/auth/login" preserveReturnTo />;
  }

  if (!isAdminUser(user)) {
    redirect("/dashboard");
  }

  return (
    <ScopeProvider>
      <div className="portal-shell flex h-screen bg-[#F8F6FB] font-sans overflow-hidden dashboard-portal">
        <SessionSync />
        <AdminSidebar user={{ name: user.name, email: user.email }} />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <DashboardNavbar user={user} />
          <main className="portal-main flex-1 min-h-0 overflow-y-auto">
            <div className="flex min-h-full flex-col px-2 pt-1 pb-6 sm:px-2 sm:pt-1.5 sm:pb-8 max-w-[1400px]">{children}</div>
          </main>
        </div>
      </div>
    </ScopeProvider>
  );
}

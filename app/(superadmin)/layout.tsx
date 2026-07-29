import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { AdminSidebar } from "@/components/layout/Admin-Dashboard-sidebar";
import AdminDashboardNavbar from "@/components/layout/Admin-Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import { isAdminUser } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function SuperadminLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  if (!isAdminUser(user)) {
    redirect("/dashboard");
  }

  return (
    <ScopeProvider>
      <div className="flex flex-col h-screen bg-[#EFEAF2] font-sans overflow-hidden dashboard-portal">
        <SessionSync />
        <AdminDashboardNavbar user={user} />
        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="flex min-h-full flex-col w-full max-w-full px-1.5 sm:px-3 pt-3 pb-10">{children}</div>
        </main>
      </div>
    </ScopeProvider>
  );
}

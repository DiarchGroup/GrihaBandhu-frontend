import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { isPlatformAdmin } from "@/lib/server/platform-admin";
import AdminDashboardNavbar from "@/components/layout/Admin-Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function PlatformAdminLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Platform admin only — an org admin here would see cross-org data. Sending
  // them to /orgadmin-dashboard rather than the portal keeps their own section.
  if (!(await isPlatformAdmin())) {
    redirect("/orgadmin-dashboard");
  }

  return (
    <ScopeProvider>
      {/* no overflow clipping/scroll container here — the document scrolls so the navbar's sticky top-0 works */}
      <div className="flex flex-col min-h-screen bg-black text-white font-sans dashboard-portal">
        <SessionSync />
        <AdminDashboardNavbar user={user} variant="platformadmin" />
        <main className="flex-1 bg-black">
          <div className="flex min-h-full flex-col w-full max-w-full px-3 sm:px-6 lg:px-8 pt-4 pb-12 bg-black">
            {children}
          </div>
        </main>
      </div>
    </ScopeProvider>
  );
}

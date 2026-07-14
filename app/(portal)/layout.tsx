import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { PortalSidebar } from "@/components/layout/Dashboard-sidebar";
import DashboardNavbar from "@/components/layout/Dashboard-navbar";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen bg-[#F3F4F6] font-sans overflow-hidden dashboard-portal">
      <PortalSidebar user={user} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <DashboardNavbar user={user} />
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 max-w-[1400px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

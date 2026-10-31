import { AccountScopeProvider } from "@/features/account/account-scope";
import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { isFinanceUser } from "@/lib/server/finance-access";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { isOrgAdminUser } from "@/lib/roles";
import AdminDashboardNavbar from "@/components/layout/Admin-Dashboard-navbar";
import { ScopeProvider } from "@/lib/scope";
import SessionSync from "@/components/auth/SessionSync";
import UserJourneyTracker from "@/components/analytics/UserJourneyTracker";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function FinanceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Finance is a project role, not an org role — backend lookup, not a session
  // check. resolveHomeRoute sends rejects to their own home in one hop.
  if (!(await isFinanceUser()) && !isOrgAdminUser(user)) {
    redirect(await resolveHomeRoute(user));
  }

  return (
    <AccountScopeProvider userId={user.id} organizationId={user.organizationId}>
      <ScopeProvider>
        {/* no scroll container — the document scrolls so the navbar's sticky top-0 works */}
        <div className="flex flex-col min-h-screen bg-black text-white font-sans dashboard-portal">
          <SessionSync />
          <UserJourneyTracker
            organizationId={user.organizationId ?? undefined}
          />
          {/* Admin navbar, finance variant */}
          <AdminDashboardNavbar user={user} variant="finance" />
          <main className="flex-1 bg-black">
            <div className="flex min-h-full flex-col w-full max-w-full px-3 sm:px-6 lg:px-8 pt-4 pb-12 bg-black">
              {children}
            </div>
          </main>
        </div>
      </ScopeProvider>
    </AccountScopeProvider>
  );
}

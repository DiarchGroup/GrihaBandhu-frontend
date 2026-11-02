import { AccountScopeProvider } from "@/features/account/account-scope";
import Link from "next/link";
import { ArrowLeft, Bell, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
export const dynamic = "force-dynamic";
export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getAuthenticatedUser();
  if (!user) return <ExternalRedirect loginRedirect />;
  return (
    <AccountScopeProvider userId={user.id} organizationId={user.organizationId}>
      <main className="dashboard-portal min-h-screen bg-black px-4 py-6 text-white sm:px-6 sm:py-8 lg:px-8">
        <div className="mx-auto w-full max-w-[1400px] space-y-7">
          <nav
            aria-label="Account navigation"
            className="feature-workspace flex flex-wrap gap-2 border-b border-[#C9A24D]/25 pb-5 text-sm"
          >
            <Button asChild dark variant="secondary">
              <Link href={await resolveHomeRoute(user)}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to workspace
              </Link>
            </Button>
            <Button asChild dark variant="secondary">
              <Link href="/account-notifications">
                <Bell className="size-4" aria-hidden="true" />
                Inbox
              </Link>
            </Button>
            <Button asChild dark variant="secondary">
              <Link href="/account-preferences">
                <Settings className="size-4" aria-hidden="true" />
                Account preferences
              </Link>
            </Button>
          </nav>
          {children}
        </div>
      </main>
    </AccountScopeProvider>
  );
}

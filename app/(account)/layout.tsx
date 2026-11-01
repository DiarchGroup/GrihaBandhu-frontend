import { AccountScopeProvider } from "@/features/account/account-scope";
import Link from "next/link";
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
      <main className="dashboard-portal min-h-screen bg-black p-4 text-white sm:p-8">
        <div className="mx-auto max-w-4xl space-y-7">
          <nav className="flex flex-wrap gap-5 text-sm">
            <Link href={await resolveHomeRoute(user)}>Back to workspace</Link>
            <Link href="/account-notifications">Inbox</Link>
            <Link href="/account-preferences">Account preferences</Link>
          </nav>
          {children}
        </div>
      </main>
    </AccountScopeProvider>
  );
}

import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { getRoleFromUser, homeRouteForRole } from "@/lib/roles";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function PostLoginPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect to="/api/v1/auth/login?returnTo=/post-login" />;
  }

  redirect(homeRouteForRole(getRoleFromUser(user)));
}

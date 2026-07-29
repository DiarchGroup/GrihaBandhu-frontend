import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { homeRouteForUser } from "@/lib/roles";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function PostLoginPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  redirect(homeRouteForUser(user));
}

import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { isPlatformAdmin } from "@/lib/server/platform-admin";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function PostLoginPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Checked before the org test: a platform admin belongs to no single org, so
  // an organizationId-first check would read them as a new user.
  if (await isPlatformAdmin()) {
    return redirect("/platformadmin-overview");
  }

  // Only now does a missing org mean a genuinely new user.
  if (!user.organizationId) {
    return redirect("/welcome");
  }

  // Orgadmin and PM each have their own section; everyone else is a customer.
  return redirect(await resolveHomeRoute(user));
}

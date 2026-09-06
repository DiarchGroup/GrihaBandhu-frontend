import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function PostLoginPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // Resolve the role first: a platform admin or project-role holder belongs to
  // no single org, so an organizationId-first check would read them as new.
  const home = await resolveHomeRoute(user);

  // Only a customer with no org yet is genuinely new. /welcome guards on the
  // same rule, so sending anyone else there would just bounce back.
  if (home === "/dashboard" && !user.organizationId) {
    return redirect("/welcome");
  }

  return redirect(home);
}

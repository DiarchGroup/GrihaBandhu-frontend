import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { isPlatformAdmin } from "@/lib/server/platform-admin";
import { redirect } from "next/navigation";
import WelcomeClient from "./WelcomeClient";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return redirect("/login");
  }

  // Before the org test: a platform admin belongs to no single org, so an
  // organizationId-first check would read them as a new user.
  if (await isPlatformAdmin()) {
    return redirect("/platformadmin-overview");
  }

  // This screen is for genuinely new users. Anyone already in an org who lands
  // here (a typed URL, a stale tab) goes to their own section instead.
  if (user.organizationId) {
    return redirect(await resolveHomeRoute(user));
  }

  // Async: a project manager is "member" at the org level, so the destination
  // can only be settled after the project-role lookup.
  return <WelcomeClient user={user} destination={await resolveHomeRoute(user)} />;
}

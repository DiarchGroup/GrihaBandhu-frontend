import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { redirect } from "next/navigation";
import WelcomeClient from "./WelcomeClient";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  // Async: a project manager is "member" at the org level, so the destination
  // can only be settled after the project-role lookup.
  return <WelcomeClient user={user} destination={await resolveHomeRoute(user)} />;
}

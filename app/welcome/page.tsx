import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { redirect } from "next/navigation";
import ExternalRedirect from "@/components/auth/ExternalRedirect";
import WelcomeClient from "./WelcomeClient";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  const home = await resolveHomeRoute(user);

  // If user has opted to skip landing page, route straight to home/dashboard.
  if (user.skipLandingPage === true) {
    return redirect(home);
  }

  return <WelcomeClient user={user} destination={home} />;
}

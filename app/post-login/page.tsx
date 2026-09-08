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

  // Resolve the home route for the user
  const home = await resolveHomeRoute(user);

  // If user opted to skip landing page, route straight to dashboard/home
  if (user.skipLandingPage === true) {
    return redirect(home);
  }

  // Always show welcome landing page unless skipLandingPage is true
  return redirect("/welcome");
}

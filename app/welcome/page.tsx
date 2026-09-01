import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { redirect } from "next/navigation";
import WelcomeClient from "./WelcomeClient";

export const dynamic = "force-dynamic";

// The only route resolveHomeRoute returns for a customer.
const CUSTOMER_HOME = "/dashboard";

export default async function WelcomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return redirect("/login");
  }

  // Customers only. resolveHomeRoute returns the portal for a customer and a
  // dedicated section for every other role, so anything else means this screen
  // isn't theirs — including a platform admin or project-role holder who has no
  // organizationId and would otherwise read as a brand-new user.
  const home = await resolveHomeRoute(user);
  if (home !== CUSTOMER_HOME) {
    return redirect(home);
  }

  // A customer already in an org isn't new either; only the portal is left to
  // send them to.
  if (user.organizationId) {
    return redirect(home);
  }

  return <WelcomeClient user={user} destination={home} />;
}

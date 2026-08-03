import { getAuthenticatedUser } from "@/lib/server/auth";
import { homeRouteForUser } from "@/lib/roles";
import { redirect } from "next/navigation";
import WelcomeClient from "./WelcomeClient";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  return <WelcomeClient user={user} destination={homeRouteForUser(user)} />;
}

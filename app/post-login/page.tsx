import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import ExternalRedirect from "@/components/auth/ExternalRedirect";

export const dynamic = "force-dynamic";

export default async function PostLoginPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return <ExternalRedirect loginRedirect />;
  }

  // A new user won't belong to any organization yet.
  const isNewUser = !user.organizationId;
  
  if (isNewUser) {
    redirect("/welcome");
  } else {
    redirect("/dashboard");
  }
}

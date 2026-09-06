import { cache } from "react";
import { getAuthenticatedUser } from "./auth";
import { PLATFORM_ADMIN_EMAIL } from "@/lib/platform-admin-email";

export { PLATFORM_ADMIN_EMAIL };

// True for the platform admin, who alone may read cross-org endpoints such as
// GET /api/v1/organizations. Every other caller 403s there.
export const isPlatformAdmin = cache(async function isPlatformAdmin(): Promise<boolean> {
  const user = await getAuthenticatedUser();
  if (!user) return false;
  if (user.isPlatformAdmin === true) return true;
  return user.email?.toLowerCase().trim() === PLATFORM_ADMIN_EMAIL;
});

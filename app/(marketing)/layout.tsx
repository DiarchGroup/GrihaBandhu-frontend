import { ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const isFromLogo =
    headerStore.get("x-from-logo") === "1" ||
    cookieStore.get("from_logo")?.value === "1" ||
    /(orgadmin|finance|pm-|sitesv-|design-|engg-|platformadmin|dashboard|welcome|client-portal)/i.test(headerStore.get("referer") || "");

  const user = await getAuthenticatedUser();

  // Auto-redirect guard: routes logged-in users to their dashboard/welcome,
  // with an exception when navigating via clicking the logo to view the landing page.
  if (!isFromLogo && user) {
    const home = await resolveHomeRoute(user);
    if (user.skipLandingPage === true) {
      redirect(home);
    } else {
      redirect("/welcome");
    }
  }

  const initialUser = user
    ? {
        name: user.name,
        email: user.email,
        orgRoles: user.orgRoles,
        isPlatformAdmin: user.isPlatformAdmin,
      }
    : null;

  return (
    <div className="marketing-site min-h-screen bg-white flex flex-col font-satoshi text-[#0D0B0E]">
      <Navbar initialUser={initialUser} />
      <div className="flex-1">
        {children}
      </div>
      <Footer />
    </div>
  );
}

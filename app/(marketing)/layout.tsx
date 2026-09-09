import { ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();
  if (user) {
    const home = await resolveHomeRoute(user);
    if (user.skipLandingPage === true) {
      redirect(home);
    } else {
      redirect("/welcome");
    }
  }

  return (
    <div className="marketing-site min-h-screen bg-white flex flex-col font-satoshi text-[#0D0B0E]">
      <Navbar />
      <div className="flex-1">
        {children}
      </div>
      <Footer />
    </div>
  );
}

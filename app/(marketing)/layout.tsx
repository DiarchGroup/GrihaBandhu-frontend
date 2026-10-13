import { ReactNode } from "react";
import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  robots: { index: true, follow: true },
};

// Reads no cookies or headers on purpose: that keeps the marketing subpages
// static, so navbar clicks are served from the CDN instead of a server render.
// The signed-in redirect lives on the home page (page.tsx); the Navbar resolves
// the current user client-side.
export default function MarketingLayout({ children }: { children: ReactNode }) {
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

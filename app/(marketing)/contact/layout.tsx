import type { Metadata } from "next";
import { ReactNode } from "react";

// The page reads ?location= via useSearchParams; rendering per request keeps it
// server-rendered instead of bailing out to client-side rendering.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact GrihaBandhu — Start Your Home Construction Project",
  description: "Connect with our team to start your custom home project. Schedule a consultation, explore cost estimates, and get expert guidance within four hours.",
  alternates: {
    canonical: "https://www.grihabandhu.com/contact",
  },
  openGraph: {
    title: "Contact GrihaBandhu — Start Your Home Construction Project",
    description: "Connect with our team to start your custom home project. Schedule a consultation, explore cost estimates, and get expert guidance within four hours.",
    url: "https://www.grihabandhu.com/contact",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

export default function ContactLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

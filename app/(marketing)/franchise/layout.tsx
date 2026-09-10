import type { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Construction Franchise & Partner Network | GrihaBandhu",
  description: "Join India's fastest-growing turnkey construction franchise network. Partner with GrihaBandhu to bring high-tech, transparent homebuilding to your city.",
  alternates: {
    canonical: "https://www.grihabandhu.com/franchise",
  },
  openGraph: {
    title: "Construction Franchise & Partner Network | GrihaBandhu",
    description: "Join India's fastest-growing turnkey construction franchise network. Partner with GrihaBandhu to bring high-tech, transparent homebuilding to your city.",
    url: "https://www.grihabandhu.com/franchise",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

export default function FranchiseLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

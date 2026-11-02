import type { Metadata } from "next";
import { ReactNode } from "react";
import OptionalAnalytics from "@/components/analytics/OptionalAnalytics";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";
import "./workspaces.css";

// Google Analytics (gtag.js). Configurable via env, defaults to the property ID.
const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "G-PXNP35J6CK";

// Define mock variables locally to bypass next/font/google internet requests in offline sandbox
const anton = { variable: "--font-header-google" };
const jetbrainsMono = { variable: "--font-mono-google" };
const spaceGrotesk = { variable: "--font-space-google" };
const inter = { variable: "--font-inter-google" };

export const metadata: Metadata = {
  metadataBase: new URL("https://www.grihabandhu.com"),
  // App routes are private by default; the public marketing layout opts in.
  robots: { index: false, follow: false },
  title: "GrihaBandhu - Live Construction & Homebuilding in India",
  description:
    "India's premier live construction ecosystem. Design, manage, and follow your home build through project plans, payment records and site updates.",
  alternates: {
    canonical: "https://www.grihabandhu.com",
  },
  openGraph: {
    title: "Grihabandhu - India's First Live Construction Ecosystem",
    description:
      "India's first live construction ecosystem. Design, manage and follow your home build through project plans, payment records and site updates.",
    url: "https://www.grihabandhu.com",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} ${inter.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..700&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap"
        />
      </head>
      {/* Extensions (Grammarly et al.) add attributes to <body> before React
          hydrates; suppress the resulting one-level attribute mismatch. */}
      <body suppressHydrationWarning>
        <OptionalAnalytics measurementId={GA_MEASUREMENT_ID} />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}

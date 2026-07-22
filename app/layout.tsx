import type { Metadata } from "next";
import { ReactNode } from "react";
import Script from "next/script";
import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

// Google Analytics (gtag.js). Configurable via env, defaults to the property ID.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "G-PXNP35J6CK";

// Define mock variables locally to bypass next/font/google internet requests in offline sandbox
const anton = { variable: "--font-header-google" };
const jetbrainsMono = { variable: "--font-mono-google" };
const spaceGrotesk = { variable: "--font-space-google" };
const inter = { variable: "--font-inter-google" };

export const metadata: Metadata = {
  title: "Grihabandhu.com — From Empty Land to Happy Home",
  description: "One platform. Every step. Architects, engineers, contractors, materials, finance — all managed for you with 24×7 live camera transparency.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} ${inter.variable}`}>
      <body>
        {GA_MEASUREMENT_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}');
              `}
            </Script>
          </>
        )}
        <AuthKitProvider>
          <QueryProvider>{children}</QueryProvider>
        </AuthKitProvider>
      </body>
    </html>
  );
}

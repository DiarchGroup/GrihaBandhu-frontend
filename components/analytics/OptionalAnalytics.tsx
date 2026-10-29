"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
import { preferencesSchema } from "@/features/account/api";
export default function OptionalAnalytics({
  measurementId,
}: {
  measurementId: string;
}) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;
    let alive = true;
    let preferenceChanged = false;
    const apply = (allowed: boolean) => {
      if (!alive) return;
      (window as unknown as Record<string, unknown>)[
        `ga-disable-${measurementId}`
      ] = !allowed;
      setEnabled(allowed);
    };
    apply(false);
    void fetch("/api/v1/account/preferences", {
      credentials: "include",
      cache: "no-store",
    })
      .then(async (response) => {
        const parsed = preferencesSchema.safeParse(
          await response.json().catch(() => null),
        );
        if (!preferenceChanged)
          apply(response.ok && parsed.success && parsed.data.analyticsEnabled);
      })
      .catch(() => apply(false));
    const changed = (event: Event) => {
      const parsed = preferencesSchema.safeParse(
        (event as CustomEvent<unknown>).detail,
      );
      if (parsed.success) {
        preferenceChanged = true;
        apply(parsed.data.analyticsEnabled);
      }
    };
    window.addEventListener("account-preferences-changed", changed);
    return () => {
      alive = false;
      window.removeEventListener("account-preferences-changed", changed);
    };
  }, [measurementId]);
  if (!enabled || !/^G-[A-Z0-9]+$/.test(measurementId)) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script
        id="google-analytics"
        strategy="afterInteractive"
      >{`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', ${JSON.stringify(measurementId)});`}</Script>
    </>
  );
}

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
    let revision = 0;
    const apply = (allowed: boolean) => {
      if (!alive) return;
      (window as unknown as Record<string, unknown>)[
        `ga-disable-${measurementId}`
      ] = !allowed;
      setEnabled(allowed);
    };
    const refresh = async () => {
      const current = ++revision;
      apply(false);
      try {
        const response = await fetch("/api/v1/account/preferences", {
          credentials: "include",
          cache: "no-store",
        });
        const parsed = preferencesSchema.safeParse(
          await response.json().catch(() => null),
        );
        if (current === revision)
          apply(response.ok && parsed.success && parsed.data.analyticsEnabled);
      } catch {
        if (current === revision) apply(false);
      }
    };
    const changed = (event: Event) => {
      const parsed = preferencesSchema.safeParse(
        (event as CustomEvent<unknown>).detail,
      );
      if (parsed.success) {
        revision += 1;
        apply(parsed.data.analyticsEnabled);
      }
    };
    const subjectChanged = () => {
      void refresh();
    };
    void refresh();
    window.addEventListener("account-preferences-changed", changed);
    window.addEventListener("account-subject-changed", subjectChanged);
    return () => {
      alive = false;
      revision += 1;
      (window as unknown as Record<string, unknown>)[
        `ga-disable-${measurementId}`
      ] = true;
      window.removeEventListener("account-preferences-changed", changed);
      window.removeEventListener("account-subject-changed", subjectChanged);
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

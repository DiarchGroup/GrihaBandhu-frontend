"use client";

import { useEffect } from "react";

export default function SessionSync() {
  useEffect(() => {
    let cancelled = false;

    const sync = () => {
      if (cancelled) return;
      fetch("/api/session/sync", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      }).catch(() => {});
    };

    sync();

    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}

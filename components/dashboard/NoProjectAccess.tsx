"use client";

import { useEffect } from "react";

// When no access to this project (forbidden / not-found), immediately redirect to landing page
export default function NoProjectAccess({
  projectId,
  reason = "forbidden",
}: {
  projectId?: string;
  reason?: "forbidden" | "not-found" | "unavailable";
}) {
  useEffect(() => {
    try {
      document.cookie = "from_logo=1; path=/; max-age=60";
    } catch {}
    if (typeof window !== "undefined") {
      window.location.replace("/?from=logo");
    }
  }, []);

  return null;
}

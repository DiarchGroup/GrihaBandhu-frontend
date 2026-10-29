"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { accountRequest, preferencesSchema } from "@/features/account/api";
import {
  userActionTracker,
  resolveModuleAndCategory,
} from "@/lib/client/user-action";

/**
 * UserJourneyTracker mounts in authenticated layouts.
 *
 * It initiates the session if not already started, tracks page navigation
 * events with built-in deduplication, and listens for browser unload to signal
 * session end.
 */
export default function UserJourneyTracker({
  projectId,
  organizationId,
}: {
  projectId?: string;
  organizationId?: string;
}) {
  const pathname = usePathname();
  const lastPathRef = useRef<string>("");
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    let preferenceChanged = false;
    void accountRequest("account/preferences", preferencesSchema)
      .then((value) => {
        if (alive && !preferenceChanged) setEnabled(value.analyticsEnabled);
      })
      .catch(() => undefined);
    const changed = (event: Event) => {
      const detail = (event as CustomEvent<{ analyticsEnabled?: boolean }>)
        .detail;
      if (typeof detail?.analyticsEnabled === "boolean") {
        preferenceChanged = true;
        lastPathRef.current = "";
        setEnabled(detail.analyticsEnabled);
        if (!detail.analyticsEnabled) userActionTracker.reset();
      }
    };
    window.addEventListener("account-preferences-changed", changed);
    return () => {
      alive = false;
      window.removeEventListener("account-preferences-changed", changed);
    };
  }, []);

  useEffect(() => {
    // Check if path actually changed
    if (!enabled || !pathname || pathname === lastPathRef.current) return;
    lastPathRef.current = pathname;

    const { moduleName } = resolveModuleAndCategory(pathname);

    // Record page view (will automatically start session if not started)
    void userActionTracker.recordActivity({
      eventType: "page_view",
      pagePath: pathname,
      moduleName,
      projectId,
      organizationId,
      metadata: {
        title: typeof document !== "undefined" ? document.title : "",
      },
    });
  }, [pathname, projectId, organizationId, enabled]);

  useEffect(() => {
    const handleUnload = () => {
      void userActionTracker.endSession("window_close");
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, []);

  return null;
}

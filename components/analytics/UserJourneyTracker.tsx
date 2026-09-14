"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { userActionTracker, resolveModuleAndCategory } from "@/lib/client/user-action";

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

  useEffect(() => {
    // Check if path actually changed
    if (!pathname || pathname === lastPathRef.current) return;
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
  }, [pathname, projectId, organizationId]);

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

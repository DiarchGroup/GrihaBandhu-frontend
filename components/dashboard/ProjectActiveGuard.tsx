"use client";

import { useEffect } from "react";
import { isProjectDeleted, markProjectDeleted } from "@/lib/demo";

interface ProjectActiveGuardProps {
  projectId?: string | null;
}

export default function ProjectActiveGuard({ projectId }: ProjectActiveGuardProps) {
  useEffect(() => {
    const pid = projectId?.trim();
    if (!pid) return;

    const redirectToLanding = () => {
      if (typeof window !== "undefined") {
        window.location.replace("/?from=logo");
      }
    };

    // 1. Immediate check: was this project already marked as deleted?
    if (isProjectDeleted(pid)) {
      redirectToLanding();
      return;
    }

    // 2. Cross-tab BroadcastChannel listener
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("grihabandhu_project_events");
      bc.onmessage = (event) => {
        if (
          event.data?.type === "PROJECT_DELETED" &&
          (!event.data?.projectId || event.data?.projectId === pid)
        ) {
          redirectToLanding();
        }
      };
    } catch {
      // BroadcastChannel not supported
    }

    // 3. Storage event listener (fires across tabs when localStorage changes)
    const handleStorage = (e: StorageEvent) => {
      if (
        (e.key === `grb_deleted_project_${pid}` && e.newValue === "true") ||
        (e.key === "grb_deleted_project" && e.newValue === pid)
      ) {
        redirectToLanding();
      }
    };
    window.addEventListener("storage", handleStorage);

    // 4. In-tab custom event listener (when deleted within the same window/tab)
    const handleCustomEvent = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.projectId || detail.projectId === pid) {
        redirectToLanding();
      }
    };
    window.addEventListener("grb_project_deleted", handleCustomEvent);

    // 5. Active liveness check (handles deletion from another device / session / direct API)
    const checkLiveness = async () => {
      if (isProjectDeleted(pid)) {
        redirectToLanding();
        return;
      }
      // Skip pure demo mock IDs
      if (
        pid.toLowerCase() === "demo" ||
        pid === "GRB-2026-0412" ||
        pid === "00000000-0000-0000-0000-000000000001"
      ) {
        return;
      }
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(pid)}`, {
          method: "GET",
          headers: { accept: "application/json" },
          cache: "no-store",
        });
        if (res.status === 404 || res.status === 403) {
          markProjectDeleted(pid);
          redirectToLanding();
        }
      } catch {
        // Network glitches: don't redirect on transient network cutoffs
      }
    };

    // Poll every 3.5s for immediate responsiveness
    const intervalId = setInterval(checkLiveness, 3500);

    // Check immediately when user switches back to this tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkLiveness();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (bc) {
        try {
          bc.close();
        } catch {}
      }
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("grb_project_deleted", handleCustomEvent);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [projectId]);

  return null;
}

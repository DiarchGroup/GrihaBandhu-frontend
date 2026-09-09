"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutGrid, ArrowRight, X } from "lucide-react";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { isDemoProject } from "@/lib/demo";

interface FirstTimeProjectBannerProps {
  currentProjectId?: string | null;
  projectName?: string | null;
}

export default function FirstTimeProjectBanner({
  currentProjectId,
  projectName: initialProjectName,
}: FirstTimeProjectBannerProps) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(currentProjectId || null);
  const [projectName, setProjectName] = useState<string | null>(initialProjectName || null);

  // Marketing pages should never show this banner
  const isMarketingPage =
    !pathname ||
    pathname === "/" ||
    pathname.startsWith("/about") ||
    pathname.startsWith("/services") ||
    pathname.startsWith("/portfolio") ||
    pathname.startsWith("/locations") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/franchise");

  useEffect(() => {
    let cancelled = false;

    async function checkEligibility() {
      try {
        let targetId = currentProjectId || null;
        let targetName = initialProjectName || null;

        // If targetId not provided via props, find from assigned projects
        if (!targetId) {
          const res = await fetch("/api/v1/projects/mine", {
            method: "GET",
            credentials: "include",
            headers: { accept: "application/json" },
            cache: "no-store",
          });
          if (cancelled) return;
          if (res.ok) {
            const data = await res.json().catch(() => null);
            const list = Array.isArray(data) ? data : data?.data;
            if (Array.isArray(list) && list.length > 0) {
              const firstReal = list.find((p: any) => !isDemoProject(p?.id, p)) || list[0];
              if (firstReal && firstReal.id) {
                targetId = firstReal.id;
                targetName = firstReal.projectName || firstReal.project_name || firstReal.name || null;
              }
            }
          }
        }

        if (cancelled || !targetId) return;

        // Skip demo projects
        if (isDemoProject(targetId)) return;

        // Check if customer explicitly dismissed this project's welcome banner
        if (typeof window !== "undefined") {
          const dismissed =
            sessionStorage.getItem(`grihabandhu_dismissed_welcome_v2_${targetId}`) ||
            localStorage.getItem(`grihabandhu_dismissed_welcome_v2_${targetId}`);
          if (dismissed === "true") return;
        }

        // Fetch project name if not yet known
        if (!targetName) {
          try {
            const res = await fetchProjectResource<any>(targetId, "");
            if (!isForbidden(res) && res) {
              const root = res.project ?? res.data ?? res;
              targetName = root.projectName || root.project_name || root.name || null;
            }
          } catch {
            // fallback
          }
        }

        if (cancelled) return;

        setProjectId(targetId);
        if (targetName) setProjectName(targetName);
        setVisible(true);
      } catch {
        // Fail silently
      }
    }

    void checkEligibility();

    return () => {
      cancelled = true;
    };
  }, [currentProjectId, initialProjectName]);

  if (isMarketingPage || !visible || !projectId) return null;

  const isAlreadyOnDashboard = pathname?.startsWith("/dashboard");
  const dashboardHref = `/dashboard?project=${encodeURIComponent(projectId)}`;

  const handleDismiss = () => {
    if (typeof window !== "undefined" && projectId) {
      try {
        sessionStorage.setItem(`grihabandhu_dismissed_welcome_v2_${projectId}`, "true");
        localStorage.setItem(`grihabandhu_dismissed_welcome_v2_${projectId}`, "true");
      } catch {
        // storage fallback
      }
    }
    setVisible(false);
  };

  const handleAction = () => {
    handleDismiss();
    if (isAlreadyOnDashboard) {
      window.scrollTo({ top: 120, behavior: "smooth" });
    }
  };

  return (
    <div className="fixed top-20 sm:top-[86px] left-1/2 z-[100] w-[95vw] max-w-[860px] animate-slideDownFromTop pointer-events-auto !font-sans">
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 rounded-2xl sm:rounded-full border border-white/15 bg-[#000000]/95 backdrop-blur-xl px-5 sm:px-6 py-3.5 sm:py-2.5 shadow-[0_25px_60px_rgba(0,0,0,0.95),0_0_35px_rgba(201,162,77,0.12)] !font-sans">
        {/* Left: Title & Subtitle */}
        <div className="flex flex-col min-w-0 pr-2 !font-sans">
          <h4 className="!font-sans text-[15px] sm:text-[16px] font-bold text-white tracking-tight leading-snug">
            Your Project is Ready
          </h4>
          <p className="!font-sans text-[12px] sm:text-[12.5px] text-zinc-400 leading-snug mt-0.5">
            Your construction project{projectName ? <> <strong className="text-white font-semibold !font-sans">({projectName})</strong></> : ""} has been set up by the team. Explore your project details and live progress.
          </p>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto !font-sans">
          {isAlreadyOnDashboard ? (
            <button
              type="button"
              onClick={handleAction}
              className="inline-flex h-9 sm:h-9.5 items-center justify-center gap-2 rounded-full bg-[#E5C383] hover:bg-[#EDCF95] px-4 sm:px-5 text-[12.5px] sm:text-[13px] font-semibold text-black transition-all active:scale-[0.98] whitespace-nowrap shadow-[0_2px_12px_rgba(229,195,131,0.25)] cursor-pointer !font-sans"
            >
              <LayoutGrid className="size-3.5 shrink-0 text-black" />
              <span className="!font-sans">Explore Project</span>
              <ArrowRight className="size-3.5 shrink-0 text-black" />
            </button>
          ) : (
            <Link
              href={dashboardHref}
              onClick={handleDismiss}
              className="inline-flex h-9 sm:h-9.5 items-center justify-center gap-2 rounded-full bg-[#E5C383] hover:bg-[#EDCF95] px-4 sm:px-5 text-[12.5px] sm:text-[13px] font-semibold text-black transition-all active:scale-[0.98] whitespace-nowrap shadow-[0_2px_12px_rgba(229,195,131,0.25)] !font-sans"
            >
              <LayoutGrid className="size-3.5 shrink-0 text-black" />
              <span className="!font-sans">Go to Dashboard</span>
              <ArrowRight className="size-3.5 shrink-0 text-black" />
            </Link>
          )}

          {/* Close Button */}
          <button
            type="button"
            onClick={handleDismiss}
            className="size-8 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer ml-0.5 !font-sans"
            aria-label="Dismiss notification"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { isDemoProject, isCreatedViaDemoForm } from "@/lib/demo";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const getCurrentRouteCardId = (path: string | null): string => {
  if (!path || path === "/" || path === "/dashboard") return "dashboard";
  if (path.startsWith("/ai-planner")) return "ai-planner";
  if (path.startsWith("/designs")) return "designs";
  if (path.startsWith("/boq")) return "boq";
  if (path.startsWith("/materials")) return "materials";
  if (path.startsWith("/live-monitor")) return "live-monitor";
  if (path.startsWith("/payments")) return "payments";
  return "dashboard";
};

const getStepStorageKey = (pid: string, stepId: string) =>
  `grihabandhu_nav_tour_step_v10_${pid || "demo"}_${stepId}`;

const checkIsStepDismissed = (pid: string, stepId: string) => {
  if (typeof window === "undefined") return false;
  try {
    const effectivePid = pid || "demo";
    const key = getStepStorageKey(effectivePid, stepId);
    const cookieName = `gb_tour_v10_${effectivePid}_${stepId}`;
    const hasCookie = document.cookie.includes(`${cookieName}=1`);
    return (
      Boolean(hasCookie) ||
      localStorage.getItem(key) === "true" ||
      sessionStorage.getItem(key) === "true"
    );
  } catch {
    return false;
  }
};

const NAV_CONNECTOR_OFFSETS: Record<string, string> = {
  dashboard: "left-[44px]",
  "ai-planner": "left-[44px]",
  designs: "left-[44px]",
  boq: "right-[52px]",
  materials: "right-[52px]",
  "live-monitor": "right-[52px]",
  payments: "right-[52px]",
};

interface TourCard {
  id: string;
  label: string;
  path: string;
  line: string;
}

const ALL_TOUR_CARDS: TourCard[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/dashboard",
    line: "View your real-time project progress, milestone status, timeline & budget overview.",
  },
  {
    id: "ai-planner",
    label: "AI Planner",
    path: "/ai-planner",
    line: "Generate architectural floor plans, vastu layouts & 2D blueprints using AI.",
  },
  {
    id: "designs",
    label: "Designs",
    path: "/designs",
    line: "Explore approved 3D exterior elevations, structural designs &  blueprint drawings.",
  },
  {
    id: "boq",
    label: "BOQ Estimator",
    path: "/boq",
    line: "Review transparent, itemized bills of quantities and material budget calculations.",
  },
  {
    id: "materials",
    label: "Material Hub",
    path: "/materials",
    line: "Track certified material procurement batches, dispatches & on-site delivery logs.",
  },
  {
    id: "live-monitor",
    label: "Live Monitor",
    path: "/live-monitor",
    line: "Watch 24×7 live on-site camera feeds to monitor construction progress in real time.",
  },
  {
    id: "payments",
    label: "Payments",
    path: "/payments",
    line: "Authorize stage-wise milestone payments safely and download verified GST invoices.",
  },
];

const DEMO_CARD_IDS = new Set(["dashboard", "ai-planner", "designs"]);
const DEMO_CARDS: TourCard[] = ALL_TOUR_CARDS.filter((c) => DEMO_CARD_IDS.has(c.id));

export default function NavlinksTourStack({ projectId: initialProjectId }: { projectId?: string | null }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const access = useOptionalProjectAccess();
  const queryProjectId = searchParams?.get("project") || "";
  const rawProjectId = access?.projectId || queryProjectId || initialProjectId || "";
  const projectId = rawProjectId.trim();
  const hasProject = Boolean(projectId);

  let router: ReturnType<typeof useRouter> | null = null;
  try {
    router = useRouter();
  } catch {}

  const isDemo = hasProject ? isDemoProject(projectId) : false;
  const baseCards = !hasProject ? [] : isDemo ? DEMO_CARDS : ALL_TOUR_CARDS;
  const currentRouteId = getCurrentRouteCardId(pathname);
  const [dismissedSteps, setDismissedSteps] = useState<Record<string, boolean>>({});

  const persistExplicitDismissal = useCallback(
    (stepId: string) => {
      if (typeof window !== "undefined") {
        try {
          const effectivePid = projectId || "demo";
          const key = getStepStorageKey(effectivePid, stepId);
          localStorage.setItem(key, "true");
          sessionStorage.setItem(key, "true");
          document.cookie = `gb_tour_v10_${effectivePid}_${stepId}=1; path=/; max-age=31536000; SameSite=Lax`;
        } catch {}
      }
    },
    [projectId]
  );

  const isCurrentRouteDismissed =
    !hasProject ||
    Boolean(dismissedSteps[currentRouteId]) ||
    checkIsStepDismissed(projectId, currentRouteId);

  const isRestrictedDemoRoute =
    isDemo &&
    (pathname?.startsWith("/boq") ||
      pathname?.startsWith("/payments") ||
      pathname?.startsWith("/materials") ||
      pathname?.startsWith("/live-monitor"));

  type TourStatus = "checking" | "show" | "hide";

  const [tourStatus, setTourStatus] = useState<TourStatus>(() => {
    if (!hasProject || isRestrictedDemoRoute) return "hide";
    if (typeof window === "undefined") return "checking";
    const isDismissed = Boolean(dismissedSteps[currentRouteId]) || checkIsStepDismissed(projectId, currentRouteId);
    return isDismissed ? "hide" : "show";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Clear out stale test keys that may have locked user out
      document.cookie = "gb_tour_v7_demo_dashboard=; path=/; max-age=0";
      document.cookie = "gb_tour_v6_demo_dashboard=; path=/; max-age=0";
      localStorage.removeItem("grihabandhu_nav_tour_step_v7_demo_dashboard");
      localStorage.removeItem("grihabandhu_nav_tour_step_v6_demo_dashboard");
      sessionStorage.removeItem("grihabandhu_nav_tour_step_v7_demo_dashboard");
      sessionStorage.removeItem("grihabandhu_nav_tour_step_v6_demo_dashboard");
    } catch {}

    if (!hasProject || isRestrictedDemoRoute) {
      setTourStatus("hide");
      return;
    }

    const isDismissed = Boolean(dismissedSteps[currentRouteId]) || checkIsStepDismissed(projectId, currentRouteId);
    setTourStatus(isDismissed ? "hide" : "show");
  }, [hasProject, isRestrictedDemoRoute, projectId, currentRouteId, dismissedSteps]);

  // Order cards so current route is at index 0 (front), others stacked behind
  const activeIndex = baseCards.findIndex((c) => c.id === currentRouteId);
  const cards = useMemo(() => {
    if (activeIndex <= 0) return baseCards;
    return [baseCards[activeIndex], ...baseCards.filter((_, i) => i !== activeIndex)];
  }, [baseCards, activeIndex]);

  const [position, setPosition] = useState<{
    left: number;
    connectorLeft: number;
    ready: boolean;
  }>({
    left: 0,
    connectorLeft: 0,
    ready: false,
  });

  const asideRef = useRef<HTMLElement>(null);
  const hasPositionedRef = useRef(false);

  const updatePosition = useCallback(() => {
    if (typeof window === "undefined") return;
    const activeCard = cards[0];
    if (!activeCard) return;

    const targetEl = document.getElementById(`tour-nav-${activeCard.id}`);
    const asideEl = asideRef.current;

    if (!targetEl || !asideEl) {
      setPosition((prev) => (!prev.ready ? prev : { ...prev, ready: false }));
      return;
    }

    const targetRect = targetEl.getBoundingClientRect();
    if (targetRect.width === 0 || targetRect.height === 0) {
      setPosition((prev) => (!prev.ready ? prev : { ...prev, ready: false }));
      return;
    }

    const asideRect = asideEl.getBoundingClientRect();
    const windowWidth = window.innerWidth;
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const popupWidth = asideRect.width || asideEl.offsetWidth || 640;

    const minMargin = 16;
    const maxLeft = Math.max(minMargin, windowWidth - popupWidth - minMargin);

    const LEFT_OFFSET = 44;
    const RIGHT_OFFSET = 52;

    const desiredLeftIfPointerOnLeft = targetCenterX - LEFT_OFFSET;

    let popupLeft: number;
    let connectorLeft: number;

    if (desiredLeftIfPointerOnLeft <= maxLeft) {
      popupLeft = Math.max(minMargin, desiredLeftIfPointerOnLeft);
      connectorLeft = Math.max(28, Math.min(targetCenterX - popupLeft, popupWidth - 28));
    } else {
      const desiredLeftIfPointerOnRight = targetCenterX - (popupWidth - RIGHT_OFFSET);
      popupLeft = Math.max(minMargin, Math.min(desiredLeftIfPointerOnRight, maxLeft));
      connectorLeft = Math.max(28, Math.min(targetCenterX - popupLeft, popupWidth - 28));
    }

    setPosition((prev) => {
      if (
        prev.ready &&
        Math.abs(prev.left - popupLeft) < 0.5 &&
        Math.abs(prev.connectorLeft - connectorLeft) < 0.5
      ) {
        return prev;
      }
      return {
        left: popupLeft,
        connectorLeft,
        ready: true,
      };
    });
    hasPositionedRef.current = true;
  }, [cards]);

  useIsomorphicLayoutEffect(() => {
    if (tourStatus !== "show") return;
    updatePosition();
  }, [tourStatus, currentRouteId, updatePosition]);

  useEffect(() => {
    if (tourStatus !== "show") return;
    const timer = setTimeout(updatePosition, 60);
    const handleResize = () => {
      updatePosition();
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize);
    };
  }, [tourStatus, updatePosition]);

  // Auto-dismiss after 10 seconds for the current link and persist so it does not show next time
  useEffect(() => {
    if (tourStatus !== "show") return;

    const timer = setTimeout(() => {
      persistExplicitDismissal(currentRouteId);
      setDismissedSteps((prev) => ({ ...prev, [currentRouteId]: true }));
      setTourStatus("hide");
    }, 10000);

    return () => clearTimeout(timer);
  }, [tourStatus, currentRouteId, persistExplicitDismissal]);

  if (tourStatus !== "show" || !hasProject || cards.length === 0) return null;

  const isLastLink = currentRouteId === (isDemo ? "designs" : "payments");

  const handleNextCard = () => {
    // 1. Mark current link as explicitly dismissed
    persistExplicitDismissal(currentRouteId);
    setDismissedSteps((prev) => ({ ...prev, [currentRouteId]: true }));

    // 2. Find next link in sequence
    const currentIndex = baseCards.findIndex((c) => c.id === currentRouteId);
    const nextCard =
      currentIndex >= 0 && currentIndex < baseCards.length - 1
        ? baseCards[currentIndex + 1]
        : null;

    if (nextCard) {
      const hasRealQuery = (queryProjectId && queryProjectId !== "demo") || (!isDemo && projectId);
      const targetHref = hasRealQuery
        ? `${nextCard.path}?project=${encodeURIComponent(queryProjectId || projectId)}`
        : nextCard.path;
      if (router) {
        router.push(targetHref);
      } else if (typeof window !== "undefined") {
        window.location.href = targetHref;
      }
    }
  };

  const handleDismissCurrent = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    persistExplicitDismissal(currentRouteId);
    setDismissedSteps((prev) => ({ ...prev, [currentRouteId]: true }));
  };

  const bringToFront = (id: string) => {
    const targetCard = baseCards.find((c) => c.id === id);
    if (!targetCard) return;
    const hasRealQuery = (queryProjectId && queryProjectId !== "demo") || (!isDemo && projectId);
    const targetHref = hasRealQuery
      ? `${targetCard.path}?project=${encodeURIComponent(queryProjectId || projectId)}`
      : targetCard.path;
    if (router) {
      router.push(targetHref);
    } else if (typeof window !== "undefined") {
      window.location.href = targetHref;
    }
  };

  return (
    <aside
      ref={asideRef}
      aria-label="Navigation feature popups"
      style={
        position.ready
          ? {
              left: `${position.left}px`,
              transform: "none",
              transition: hasPositionedRef.current
                ? "left 350ms cubic-bezier(0.16, 1, 0.3, 1)"
                : "none",
            }
          : undefined
      }
      className={`fixed top-[88px] z-[100] w-[92vw] sm:w-auto max-w-[660px] ${
        !position.ready ? "left-1/2 -translate-x-1/2" : ""
      } animate-slideDownFromTop select-none pointer-events-auto !font-sans`}
    >
      {/* Navigation Feature Popup */}
      <div className="relative !font-sans">
        {cards.map((card, index) => {
          const isFront = index === 0;

          // Do not show stacked cards/shadows behind the active popup
          if (!isFront) {
            return (
              <div
                key={card.id}
                className="hidden"
                aria-hidden="true"
                style={{ display: "none" }}
              >
                <h4>{card.label}</h4>
                <p>{card.line}</p>
              </div>
            );
          }

          return (
            <div
              key={card.id}
              className="relative shadow-[0_14px_36px_rgba(0,0,0,0.8)] border-[#E5C158] rounded-2xl sm:rounded-full bg-[#111113]/98 backdrop-blur-2xl border px-4 sm:px-6 py-2.5 sm:py-3 !font-sans"
            >
              {/* Connecting node line from navbar to front card */}
              {isFront && (
                <div
                  style={
                    position.ready
                      ? {
                          left: `${position.connectorLeft}px`,
                          transition: hasPositionedRef.current
                            ? "left 350ms cubic-bezier(0.16, 1, 0.3, 1)"
                            : "none",
                        }
                      : undefined
                  }
                  className={`hidden sm:block pointer-events-none absolute -top-5 ${
                    !position.ready ? (NAV_CONNECTOR_OFFSETS[card.id] || "left-[32%]") : ""
                  } -translate-x-1/2 z-30`}
                >
                  <svg className="w-4 h-5 overflow-visible" viewBox="0 0 16 20" fill="none">
                    <line x1="8" y1="2" x2="8" y2="18" stroke="#E5C158" strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="8" cy="2" r="3" fill="#E5C158" className="filter drop-shadow-[0_0_5px_rgba(229,193,88,0.9)]" />
                    <circle cx="8" cy="18" r="3" fill="#E5C158" />
                  </svg>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 !font-sans">
                {/* Left: Title with highlighted feature + Description */}
                <div className="flex flex-col min-w-0 flex-1 !font-sans">
                  <h4 className="!font-sans text-[13px] sm:text-[14px] font-bold text-[#E5C158] tracking-tight leading-snug">
                    {card.label}
                  </h4>
                  <p className="!font-sans text-[11px] sm:text-[11.5px] text-white/60 leading-snug mt-0.5">
                    {card.line}
                  </p>
                </div>

                {/* Right: Action button & cross icon */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center !font-sans">
                  <button
                    type="button"
                    onClick={handleNextCard}
                    className="inline-flex h-7.5 sm:h-8 items-center justify-center gap-1.5 rounded-full bg-[#E5C158] hover:bg-[#F3CE65] px-4 text-[11.5px] sm:text-[12px] font-semibold text-[#0A0A0B] transition-all active:scale-[0.98] shadow-[0_2px_12px_rgba(229,193,88,0.35)] whitespace-nowrap !font-sans cursor-pointer"
                  >
                    <span className="!font-sans">{isLastLink ? "Got it" : "Next"}</span>
                    {!isLastLink && <ArrowRight className="size-3 text-[#0A0A0B]" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleDismissCurrent}
                    className="size-7 sm:size-7.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer !font-sans"
                    aria-label="Dismiss tour"
                    title="Close"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

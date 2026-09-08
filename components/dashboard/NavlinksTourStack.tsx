"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { isDemoProject, isCreatedViaDemoForm } from "@/lib/demo";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";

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
    line: "Explore approved 3D exterior elevations, structural designs & detailed blueprint drawings.",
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

export default function NavlinksTourStack({ projectId: initialProjectId }: { projectId?: string | null }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const access = useOptionalProjectAccess();
  const queryProjectId = searchParams?.get("project") || "";
  const projectId = access?.projectId || queryProjectId || initialProjectId || "";

  const isDemo = isDemoProject(projectId);

  const getBaseCards = () => ALL_TOUR_CARDS;

  const [cards, setCards] = useState<TourCard[]>(getBaseCards);
  const [dismissed, setDismissed] = useState(false);

  const isRestrictedDemoRoute =
    isDemo &&
    (pathname?.startsWith("/boq") ||
      pathname?.startsWith("/payments") ||
      pathname?.startsWith("/materials") ||
      pathname?.startsWith("/live-monitor"));

  useEffect(() => {
    setCards(getBaseCards());
  }, [projectId]);

  useEffect(() => {
    if (typeof window === "undefined" || isRestrictedDemoRoute) return;
    try {
      const key = `grihabandhu_customer_nav_tour_v5_${projectId || "demo"}`;
      const isDismissed =
        localStorage.getItem(key) === "true" ||
        sessionStorage.getItem(key) === "true";
      setDismissed(isDismissed);
    } catch {
      setDismissed(false);
    }
  }, [projectId, isRestrictedDemoRoute]);

  // Bring active page card to front when route changes (if user didn't dismiss)
  useEffect(() => {
    if (!pathname || isRestrictedDemoRoute || dismissed || cards.length === 0) return;

    setCards((prev) => {
      const idx = prev.findIndex((c) =>
        c.path === "/dashboard"
          ? pathname === "/dashboard" || pathname === "/"
          : pathname.startsWith(c.path)
      );
      if (idx <= 0) return prev;
      const target = prev[idx];
      const remaining = prev.filter((_, i) => i !== idx);
      return [target, ...remaining];
    });
  }, [pathname, isRestrictedDemoRoute, dismissed, cards.length]);

  if (!projectId || pathname === "/demo" || isRestrictedDemoRoute || dismissed || cards.length === 0) return null;

  const persistDismissal = () => {
    if (typeof window !== "undefined") {
      try {
        const key = `grihabandhu_customer_nav_tour_v5_${projectId || "demo"}`;
        localStorage.setItem(key, "true");
        sessionStorage.setItem(key, "true");
      } catch {
        // storage fallback
      }
    }
  };

  const dismissCard = (id: string) => {
    persistDismissal();
    setCards((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        setDismissed(true);
      }
      return next;
    });
  };

  const dismissAll = () => {
    persistDismissal();
    setDismissed(true);
  };

  const bringToFront = (id: string) => {
    setCards((prev) => {
      const targetIndex = prev.findIndex((c) => c.id === id);
      if (targetIndex <= 0) return prev;
      const target = prev[targetIndex];
      const remaining = prev.filter((c) => c.id !== id);
      return [target, ...remaining];
    });
  };

  return (
    <aside
      aria-label="Navigation feature popups"
      className="fixed top-[92px] left-1/2 -translate-x-1/2 z-[100] w-[94vw] sm:w-auto sm:min-w-[700px] max-w-[860px] animate-slideDownFromTop select-none pointer-events-auto !font-sans"
    >
      {/* Popups Stacked One Behind Other */}
      <div className="relative !font-sans">
        {cards.map((card, index) => {
          const isFront = index === 0;
          const targetHref = projectId
            ? `${card.path}?project=${encodeURIComponent(projectId)}`
            : card.path;

          // Stacked offset styles for cards behind
          const translateY = index * 7;
          const scale = 1 - index * 0.025;
          const opacity = Math.max(0.25, 1 - index * 0.15);
          const zIndex = 60 - index;

          return (
            <div
              key={card.id}
              onClick={() => {
                if (!isFront) bringToFront(card.id);
              }}
              style={{
                transform: `translateY(${translateY}px) scale(${scale})`,
                opacity: opacity,
                zIndex: zIndex,
              }}
              className={`transition-all duration-300 ${
                isFront
                  ? "relative shadow-[0_20px_50px_rgba(0,0,0,0.95),0_0_35px_rgba(201,162,77,0.12)]"
                  : "absolute inset-0 cursor-pointer shadow-[0_10px_30px_rgba(0,0,0,0.6)] hover:opacity-90"
              } rounded-2xl sm:rounded-full bg-[#1C1C1E]/98 backdrop-blur-2xl border border-white/15 px-4 sm:px-6 py-2.5 sm:py-3 !font-sans`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 !font-sans">
                {/* Left: Title & One Line Description */}
                <div className="flex flex-col min-w-0 flex-1 !font-sans">
                  <h4 className="!font-sans text-[14px] sm:text-[14.5px] font-semibold text-white tracking-tight leading-snug">
                    {card.label}
                  </h4>
                  <p className="!font-sans text-[11.5px] sm:text-[12px] text-[#A1A1AA] leading-snug mt-0.5 whitespace-normal sm:whitespace-nowrap">
                    {card.line}
                  </p>
                </div>

                {/* Right: Action button & cross icon */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center !font-sans">
                  <Link
                    href={targetHref}
                    onClick={() => dismissCard(card.id)}
                    className="inline-flex h-7.5 sm:h-8 items-center justify-center gap-1.5 rounded-full bg-[#E5C383] hover:bg-[#EDCF95] px-3 sm:px-3.5 text-[11.5px] sm:text-[12px] font-semibold text-black transition-all active:scale-[0.98] shadow-[0_2px_10px_rgba(229,195,131,0.25)] whitespace-nowrap !font-sans"
                  >
                    <span className="!font-sans">Open {card.label}</span>
                    <ArrowRight className="size-3 text-black" />
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      dismissCard(card.id);
                    }}
                    className="size-6.5 sm:size-7 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer ml-0.5 !font-sans"
                    aria-label={`Dismiss ${card.label}`}
                    title="Close"
                  >
                    <X className="size-3" />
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

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchCurrentUser } from "@/lib/me";
import { homeRouteForUser } from "@/lib/roles";
import { login } from "@/lib/login";
import { POST_LOGIN_REDIRECT_KEY } from "@/components/auth/PostLoginRedirect";

export type HeroActionsUserState = {
  isLoggedIn: boolean;
  hasProject: boolean;
  dashboardHref: string;
};

interface HeroActionsProps {
  initialState?: HeroActionsUserState;
}

export default function HeroActions({ initialState }: HeroActionsProps) {
  const [userState, setUserState] = useState<HeroActionsUserState | null>(initialState ?? null);

  useEffect(() => {
    // If state is already hydrated with logged-in user, no need for client network call
    if (initialState?.isLoggedIn) return;

    let cancelled = false;

    async function checkUserProject() {
      try {
        const currentUser = await fetchCurrentUser();
        if (cancelled) return;

        if (!currentUser) {
          setUserState({
            isLoggedIn: false,
            hasProject: false,
            dashboardHref: "/dashboard",
          });
          return;
        }

        const rawUser = currentUser.user ?? currentUser.data ?? currentUser;
        const href = homeRouteForUser(rawUser) || "/dashboard";

        if (rawUser?.projectId || rawUser?.project_id) {
          setUserState({
            isLoggedIn: true,
            hasProject: true,
            dashboardHref: href,
          });
          return;
        }

        // Check if assigned to any projects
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
            setUserState({
              isLoggedIn: true,
              hasProject: true,
              dashboardHref: href,
            });
            return;
          }
        }

        setUserState({
          isLoggedIn: true,
          hasProject: false,
          dashboardHref: href,
        });
      } catch {
        if (!cancelled) {
          setUserState({
            isLoggedIn: false,
            hasProject: false,
            dashboardHref: "/dashboard",
          });
        }
      }
    }

    void checkUserProject();

    return () => {
      cancelled = true;
    };
  }, [initialState]);

  const clearFromLogo = () => {
    try {
      document.cookie = "from_logo=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie = "from_logout=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    } catch {}
  };

  const handleAction = async () => {
    clearFromLogo();
    if (userState?.isLoggedIn) {
      return;
    }

    // Fast check: is user already logged in?
    try {
      const me = await fetchCurrentUser();
      if (me) {
        const rawUser = me.user ?? me.data ?? me;
        const href = homeRouteForUser(rawUser) || "/dashboard";
        setUserState({
          isLoggedIn: true,
          hasProject: false,
          dashboardHref: href,
        });
        window.location.href = href;
        return;
      }
    } catch {}

    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, "/post-login");
    } catch {
      // Storage unavailable
    }
    login();
  };

  const isLoggedIn = Boolean(userState?.isLoggedIn);
  const dashboardHref = userState?.dashboardHref || "/dashboard";

  return (
    <div className="royal-hero-actions">
      {isLoggedIn ? (
        <Link href={dashboardHref} onClick={clearFromLogo} className="royal-hero-primary">
          Explore dashboard <ArrowRight size={15} />
        </Link>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="royal-hero-primary"
        >
          Explore dashboard <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}


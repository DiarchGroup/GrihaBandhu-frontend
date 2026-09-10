"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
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
    // If state is already hydrated from server, no need for redundant client network call
    if (initialState) return;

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
  }, []);

  const handleLogin = () => {
    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, "/post-login");
    } catch {
      // Storage unavailable
    }
    login();
  };

  // State 3: Logged in, has project -> View project only
  if (userState?.isLoggedIn && userState?.hasProject) {
    return (
      <div className="royal-hero-actions">
        <Link href={userState.dashboardHref} className="royal-hero-primary">
          View project <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  // State 1: Not logged in -> Both buttons redirect to Login Page
  if (userState && !userState.isLoggedIn) {
    return (
      <div className="royal-hero-actions">
        <button
          type="button"
          onClick={handleLogin}
          className="royal-hero-primary"
        >
          Start your project <ArrowUpRight size={15} />
        </button>
        <button
          type="button"
          onClick={handleLogin}
          className="royal-hero-secondary"
        >
          View project <ArrowRight size={15} />
        </button>
      </div>
    );
  }

  // State 2: Logged in, no project (or initial fallback) -> Both buttons redirect to Dashboard
  const href = userState?.dashboardHref ?? "/dashboard";

  return (
    <div className="royal-hero-actions">
      <Link href={href} className="royal-hero-primary">
        Start your project <ArrowUpRight size={15} />
      </Link>
      <Link href={href} className="royal-hero-secondary">
        View project <ArrowRight size={15} />
      </Link>
    </div>
  );
}


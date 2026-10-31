"use client";

import { UnreadBadge } from "@/features/account/notifications";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Building2,
  Mail,
  LogOut,
  BadgeCheck,
  ShieldCheck,
  Home,
  Palette,
  Package,
  CreditCard,
  Video,
  Sparkles,
  Calculator,
  CalendarDays,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import AccountRow from "./AccountRow";
import { getRoleFromUser } from "@/lib/roles";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { toProjectAccess } from "@/lib/permissions";
import { useQuery } from "@tanstack/react-query";

function GoldBellIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className}>
      <path
        d="M10 2.5C7.23858 2.5 5 4.73858 5 7.5V11L3.5 13.5H16.5L15 11V7.5C15 4.73858 12.7614 2.5 10 2.5Z"
        fill="#E5C158"
      />
      <path
        d="M8 15.5C8.5 16.7 9.2 17 10 17C10.8 17 11.5 16.7 12 15.5"
        stroke="#E5C158"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="10" cy="13.5" r="1" fill="#9D4EDD" />
    </svg>
  );
}

const navLinks = [
  {
    href: "/account-workflows",
    label: "Consultations & proposals",
    icon: CalendarDays,
  },
  { href: "/documents", label: "Documents", icon: Package },
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/ai-planner", label: "AI Planner", icon: Sparkles },
  { href: "/designs", label: "Designs", icon: Palette },
  { href: "/boq", label: "BOQ Estimator", icon: Calculator },
  { href: "/materials", label: "Material Hub", icon: Package },
  { href: "/live-monitor", label: "Live Monitor", icon: Video },
  { href: "/payments", label: "Payments", icon: CreditCard },
];

export default function DashboardNavbar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const role = getRoleFromUser(user);
  const {
    projectId,
    access: ssrAccess,
    roleLabels: ssrRoleLabels,
  } = useProjectAccess();

  // The layout already resolves /me server-side, so this refetch is not needed
  // for correctness — it exists so the call is visible in the browser's network
  // tab. Seeded with the SSR value, so the dropdown never renders empty first.
  const { data: liveAccess } = useQuery({
    queryKey: ["project-me", projectId],
    queryFn: async () => {
      const raw = await fetchProjectResource<unknown>(projectId, "me");
      return isForbidden(raw) ? null : toProjectAccess(raw);
    },
    enabled: !!projectId,
    initialData: ssrAccess,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const access = liveAccess ?? ssrAccess;
  // Recomputed from the live payload; falls back to the SSR labels.
  const roleLabels = liveAccess
    ? liveAccess.project.roles.map((r) => r.name)
    : ssrRoleLabels;

  const visibleLinks = navLinks;

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "US";

  const roleLabel = role === "PLATFORM_ADMIN" ? "Admin" : role;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleNavClick = (targetPid?: string) => {
    const pid = targetPid?.trim();
    if (!pid) return;
    try {
      document.cookie = `grihabandhu_active_project_id=${encodeURIComponent(pid)}; path=/; max-age=2592000; SameSite=Lax`;
      document.cookie = `grb_last_admin_project=${encodeURIComponent(pid)}; path=/; max-age=2592000; SameSite=Lax`;
      localStorage.setItem("grihabandhu_active_project_id", pid);
      sessionStorage.setItem("grihabandhu_active_project_id", pid);
      localStorage.setItem("grb_last_admin_project", pid);
      sessionStorage.setItem("grb_last_admin_project", pid);
    } catch {}
  };

  const isActiveLink = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard" || pathname === "/"
      : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#070707] text-white border-b border-neutral-900/80 shrink-0">
      <div className="mx-auto max-w-[1440px] h-[76px] px-4 sm:px-6 lg:px-8 flex items-center justify-between relative">
        {/* Left Side: Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            prefetch={false}
            onClick={(e) => {
              try {
                document.cookie = "from_logo=1; path=/; max-age=60";
              } catch {}
              e.preventDefault();
              window.location.href = "/";
            }}
            className="flex items-center gap-2 select-none hover:opacity-90 transition-opacity cursor-pointer"
          >
            <img
              src="/grihabandhu-blue-gold-logo.webp"
              alt="GrihaBandhu"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Right Side: Navigation Pill Bar + Action Buttons (Bell + Profile) */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0 ml-auto">
          {/* Glowing Pill Navigation Bar (Desktop) */}
          <div className="hidden xl:flex items-center justify-center relative">
            {/* Soft warm gold ambient halo behind the pill capsule */}
            <div className="absolute inset-0 bg-[#C9A24D]/20 blur-2xl rounded-full pointer-events-none" />

            <nav className="relative flex items-center gap-1.5 p-1.5 rounded-full bg-[#141416] border border-[#3E3423]/90 shadow-[0_0_40px_rgba(201,162,77,0.22)]">
              {visibleLinks.map((link) => {
                const Icon = link.icon;
                const isActive = isActiveLink(link.href);
                const targetHref =
                  projectId && projectId.trim() !== ""
                    ? `${link.href}?project=${encodeURIComponent(projectId)}`
                    : link.href;

                return (
                  <Link
                    key={link.href}
                    id={`tour-nav-${link.href.replace("/", "")}`}
                    data-tour-nav={link.href.replace("/", "")}
                    href={targetHref}
                    // Warm the RSC payload so the click hits a cached entry.
                    prefetch
                    scroll={false}
                    onClick={() => handleNavClick(projectId)}
                    className={`flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 select-none ${
                      isActive
                        ? "bg-[#24211A] text-white border border-[#9A7D43] shadow-[0_0_15px_rgba(201,162,77,0.30)]"
                        : "text-zinc-300 hover:text-white hover:bg-white/5 border border-transparent"
                    }`}
                  >
                    <Icon
                      className={`size-3.5 shrink-0 ${isActive ? "text-[#E5C158]" : "text-zinc-400"}`}
                      strokeWidth={1.75}
                    />
                    <span className="leading-none">{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Glowing Notification Bell */}
          <Link
            href="/account-notifications"
            aria-label="Notifications"
            title="Notifications"
            className="relative grid size-10 place-items-center rounded-xl bg-[#141416] border border-[#3E3423]/90 text-[#E5C158] hover:bg-[#1F1F22] hover:border-[#9A7D43] transition-all cursor-pointer shadow-[0_0_15px_rgba(201,162,77,0.15)] shrink-0"
          >
            <GoldBellIcon className="size-4" />
            <UnreadBadge />
          </Link>

          {/* User Account */}
          <div
            ref={menuRef}
            className="relative flex items-center gap-0.5 shrink-0"
          >
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-0.5 rounded-full p-1 hover:bg-white/5 transition-colors cursor-pointer select-none"
            >
              <div className="size-10 rounded-full bg-gradient-to-br from-[#2B123C] to-[#3D1A52] text-white text-xs font-bold ring-2 ring-[#9A7D43]/60 flex items-center justify-center shadow-md overflow-hidden">
                {initials}
              </div>
              <ChevronDown
                className={`size-4 text-zinc-400 transition-transform duration-200 ${menuOpen ? "rotate-180 text-white" : ""}`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2.5 w-[276px] rounded-[14px] border border-[#C9A45C]/20 bg-[#0a0a0a]/95 p-2 grid gap-[3px] shadow-[0_18px_45px_rgba(0,0,0,0.5)] z-50 animate-fadeIn text-left backdrop-blur-md"
              >
                <AccountRow
                  icon={<Mail size={15} className="shrink-0" />}
                  label="User ID"
                  value={user.email}
                />
                <AccountRow
                  icon={<Building2 size={15} className="shrink-0" />}
                  label="Access Role"
                  value={roleLabel}
                />

                {/* From GET /projects/:projectId/me. Each row is dropped when
                    the payload has nothing for it, rather than showing blank. */}
                {roleLabels.length > 0 && (
                  <AccountRow
                    icon={<BadgeCheck size={15} className="shrink-0" />}
                    label="Project Role"
                    value={roleLabels.join(", ")}
                  />
                )}

                {access.identity.platformAdmin && (
                  <AccountRow
                    icon={<ShieldCheck size={15} className="shrink-0" />}
                    label="Platform Admin"
                    value="Yes"
                  />
                )}

                {/* The pill bar is hidden below xl, so the links live here on
                    small screens instead of in a separate drawer. */}
                <div className="xl:hidden grid gap-[3px]">
                  {visibleLinks.map((link) => {
                    const Icon = link.icon;
                    const isActive = isActiveLink(link.href);
                    const targetHref =
                      projectId && projectId.trim() !== ""
                        ? `${link.href}?project=${encodeURIComponent(projectId)}`
                        : link.href;

                    return (
                      <Link
                        key={link.href}
                        href={targetHref}
                        prefetch
                        scroll={false}
                        role="menuitem"
                        onClick={() => {
                          handleNavClick(projectId);
                          setMenuOpen(false);
                        }}
                        className={`flex items-center gap-2 min-h-[37px] px-2 rounded-lg text-[11px] font-bold tracking-[0.02em] transition-colors ${
                          isActive
                            ? "bg-[#C9A45C]/10 text-white"
                            : "text-white/90 hover:bg-[#C9A45C]/10"
                        }`}
                      >
                        <Icon
                          size={16}
                          className={`shrink-0 ${isActive ? "text-[#E5C158]" : ""}`}
                        />
                        <span className="truncate">{link.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => logout()}
                  className="w-full flex items-center gap-2 min-h-[37px] px-2 rounded-lg text-[10px] font-extrabold tracking-[0.04em] text-white/80 hover:bg-[#C9A45C]/10 hover:text-white transition-colors cursor-pointer"
                >
                  <LogOut size={15} className="shrink-0" /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

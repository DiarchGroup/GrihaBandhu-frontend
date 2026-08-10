"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Building2, Mail, LogOut, Home, Palette, Box, CreditCard, Video, Brain, Calculator, BadgeCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import { getRoleFromUser } from "@/lib/roles";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { toProjectAccess } from "@/lib/permissions";
import { useQuery } from "@tanstack/react-query";

const navLinks = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/designs", label: "Designs", icon: Palette },
  { href: "/materials", label: "Material Hub", icon: Box },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/live-monitor", label: "Live Monitor", icon: Video },
  { href: "/ai-planner", label: "AI Planner", icon: Brain },
  { href: "/boq", label: "BOQ Estimator", icon: Calculator },
];

export default function DashboardNavbar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const role = getRoleFromUser(user);
  const { projectId, access: ssrAccess, roleLabels: ssrRoleLabels } = useProjectAccess();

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
    // initialData is treated as fresh by default, which would skip the request
    // entirely. Stale-on-arrival + refetchOnMount guarantees the call is made.
    initialDataUpdatedAt: 0,
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });

  const access = liveAccess ?? ssrAccess;
  // Recomputed from the live payload; falls back to the SSR labels.
  const roleLabels =
    liveAccess ? liveAccess.project.roles.map((r) => r.name) : ssrRoleLabels;

  const visibleLinks = navLinks;

  const initials =
    user?.name?.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "US";

  const roleLabel = role === "PLATFORM_ADMIN" ? "Admin" : role;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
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

  return (
    <header className="h-[68px] bg-white border-b border-[#E5E7EB] flex items-center justify-between px-4 sm:px-6 shrink-0 z-30 sticky top-0 w-full">
      {/* Left: Brand Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2 select-none hover:opacity-90 transition-opacity"
        >
          <img
            src="/grihabandhu-blue-gold-logo.webp"
            alt="Griha Bandhu"
            className="h-8 sm:h-9 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Center/Right: Floating Dark Purple Navigation Pill Bar */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0 ml-auto z-20">
        <nav className="hidden xl:flex items-center gap-1 bg-[#290B42] rounded-full p-1.5 border border-[#3E1A61]/80 shadow-lg shadow-purple-950/20 max-w-full overflow-x-auto scrollbar-none">
          {visibleLinks.map((link) => {
            const Icon = link.icon;
            const active =
              pathname === link.href ||
              (link.href === "/dashboard" && pathname === "/");

            return (
              <Link
                key={link.href}
                href={link.href}
                // Warm the RSC payload so the click hits a cached entry.
                prefetch
                className={
                  active
                    ? "bg-[#613689] text-white rounded-full px-4 py-1.5 text-xs font-medium flex items-center gap-2 shadow-[0_0_12px_rgba(255,255,255,0.4)] border border-white/50 transition-all select-none"
                    : "text-white hover:bg-white/15 rounded-full px-3.5 py-1.5 text-xs font-medium flex items-center gap-2 transition-all select-none hover:shadow-[0_0_10px_rgba(255,255,255,0.2)]"
                }
              >
                <Icon className="size-3.5 text-white" />
                <span className="text-white font-medium text-xs tracking-wide">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Notification Bell */}
        <button
          type="button"
          aria-label="Notifications"
          className="size-10 rounded-xl bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#7C3AED] border border-[#E5E7EB] grid place-items-center transition-colors cursor-pointer relative shrink-0"
        >
          <Bell className="size-5 text-[#7C3AED]" />
        </button>

        {/* User Profile Avatar with Dropdown */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full p-0.5 text-left hover:opacity-90 transition-opacity cursor-pointer group select-none"
          >
            <div className="size-10 rounded-full bg-[#1F2937] text-white flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden ring-2 ring-purple-950/10 shadow-sm">
              {initials}
            </div>
            <ChevronDown
              className={`size-3.5 text-[#4B5563] transition-transform duration-200 ${menuOpen ? "rotate-180" : ""
                }`}
            />
          </button>

          {menuOpen && (
            <div role="menu" className="lux-account-dropdown animate-fadeIn">
              <div className="flex flex-col mb-1 mt-1 gap-1">
                <div className="flex items-center gap-2 rounded-lg text-white/90 text-[10px] font-bold tracking-[0.04em] min-h-[37px] px-2 w-full hover:bg-white/10 transition-colors">
                  <Mail size={15} className="shrink-0" />
                  <span className="truncate">User ID: <span className="font-medium text-white/70">{user.email}</span></span>
                </div>
                <div className="flex items-center gap-2 rounded-lg text-white/90 text-[10px] font-bold tracking-[0.04em] min-h-[37px] px-2 w-full hover:bg-white/10 transition-colors capitalize">
                  <Building2 size={15} className="shrink-0" />
                  <span className="truncate">Access Role: <span className="font-medium text-white/70">{roleLabel}</span></span>
                </div>

                {/* From GET /projects/:projectId/me. Each row is dropped when
                    the payload has nothing for it, rather than showing blank. */}
                {roleLabels.length > 0 && (
                  <div className="flex items-center gap-2 rounded-lg text-white/90 text-[10px] font-bold tracking-[0.04em] min-h-[37px] px-2 w-full hover:bg-white/10 transition-colors">
                    <BadgeCheck size={15} className="shrink-0" />
                    <span className="truncate" title={roleLabels.join(", ")}>
                      Project Role: <span className="font-medium text-white/70">{roleLabels.join(", ")}</span>
                    </span>
                  </div>
                )}

                {access.identity.platformAdmin && (
                  <div className="flex items-center gap-2 rounded-lg text-white/90 text-[10px] font-bold tracking-[0.04em] min-h-[37px] px-2 w-full hover:bg-white/10 transition-colors">
                    <ShieldCheck size={15} className="shrink-0" />
                    <span className="truncate">Platform Admin: <span className="font-medium text-white/70">Yes</span></span>
                  </div>
                )}

              </div>

              {/* Mobile Only Links inside Dropdown since pill nav hides on small screens */}
              <div className="xl:hidden flex flex-col gap-[3px]">
                {visibleLinks.map((link) => (
                  <Link key={link.href} href={link.href} role="menuitem" onClick={() => setMenuOpen(false)}>
                    <link.icon size={15} /> {link.label}
                  </Link>
                ))}
                <div className="h-px bg-white/10 my-1 mx-2" />
              </div>

              <button type="button" role="menuitem" onClick={() => logout()}>
                <LogOut size={15} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function InfoRow({
  icon,
  label,
  value,
  mono,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  badge?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2">
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">{label}</p>
        {badge ? (
          <span className="inline-block mt-0.5 rounded-md bg-[#F0FDF4] px-1.5 py-0.5 text-[11px] font-bold text-[#16A34A]">
            {value}
          </span>
        ) : (
          <p className={`text-[13px] text-[#111827] truncate ${mono ? "font-mono" : "font-semibold"}`}>{value}</p>
        )}
      </div>
    </div>
  );
}

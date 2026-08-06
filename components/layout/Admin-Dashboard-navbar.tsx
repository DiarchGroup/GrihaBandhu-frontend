"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Mail, Building2, Menu, X, UserRound } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import { getRoleFromUser } from "@/lib/roles";

function OverviewHomeIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
      <path d="M8 1.75L1.75 6.75V14.25C1.75 14.6642 2.08579 15 2.5 15H6.25V10.5H9.75V15H13.5C13.9142 15 14.25 14.6642 14.25 14.25V6.75L8 1.75Z" />
    </svg>
  );
}

function ChartLineIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2.5 12.5L6.5 7.5L9.5 10.5L13.5 4.5" />
      <path d="M10.5 4.5H13.5V7.5" />
    </svg>
  );
}

function GoldBellIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className}>
      <path d="M10 2.5C7.23858 2.5 5 4.73858 5 7.5V11L3.5 13.5H16.5L15 11V7.5C15 4.73858 12.7614 2.5 10 2.5Z" fill="#E5C158" />
      <path d="M8 15.5C8.5 16.7 9.2 17 10 17C10.8 17 11.5 16.7 12 15.5" stroke="#E5C158" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="10" cy="13.5" r="1" fill="#9D4EDD" />
    </svg>
  );
}

const adminNavItems = [
  { label: "Overview", href: "/admin-dashboard", isOverview: true },
  { label: "Projects", href: "/admin-projects" },
  { label: "Materials", href: "/admin-materials" },
  { label: "Payment", href: "/admin-payments" },
  { label: "Document", href: "/admin-documents" },
  { label: "Teams", href: "/admin-team" },
  { label: "Settings", href: "/admin-settings" },
];

function AdminDashboardNavbar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const roleLabel = getRoleFromUser(user);
  const initials =
    user?.name?.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "AD";

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const onNotifications = pathname.startsWith("/admin-notifications");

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

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#070707] text-white border-b border-neutral-900/80">
      <div className="mx-auto max-w-[1440px] h-[76px] px-4 sm:px-6 lg:px-8 flex items-center justify-between relative">
        
        {/* Left Side: Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/admin-dashboard" className="flex items-center gap-2 select-none hover:opacity-90 transition-opacity">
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
          <div className="hidden lg:flex items-center justify-center relative">
            {/* Soft warm gold ambient halo behind the pill capsule */}
            <div className="absolute inset-0 bg-[#C9A24D]/20 blur-2xl rounded-full pointer-events-none" />
            
            <nav className="relative flex items-center gap-1.5 p-1.5 rounded-full bg-[#141416] border border-[#3E3423]/90 shadow-[0_0_40px_rgba(201,162,77,0.22)]">
              {adminNavItems.map((item) => {
                const isActive =
                  item.href === "/admin-dashboard"
                    ? pathname === "/admin-dashboard" || pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    className={`flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 select-none ${
                      isActive
                        ? "bg-[#24211A] text-white border border-[#9A7D43] shadow-[0_0_15px_rgba(201,162,77,0.30)]"
                        : "text-zinc-300 hover:text-white hover:bg-white/5 border border-transparent"
                    }`}
                  >
                    {item.isOverview ? (
                      <OverviewHomeIcon className={`size-3.5 shrink-0 ${isActive ? "text-white" : "text-zinc-400"}`} />
                    ) : (
                      <ChartLineIcon className={`size-3.5 shrink-0 ${isActive ? "text-[#E5C158]" : "text-zinc-400"}`} />
                    )}
                    <span className="leading-none">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Glowing Notification Bell — opens the notifications page. */}
          <Link
            href="/admin-notifications"
            prefetch={false}
            aria-label="Notifications"
            title="Notifications"
            aria-current={onNotifications ? "page" : undefined}
            className={`relative grid size-10 place-items-center rounded-xl bg-[#141416] border text-[#E5C158] hover:bg-[#1F1F22] hover:border-[#9A7D43] transition-all cursor-pointer shadow-[0_0_15px_rgba(201,162,77,0.15)] ${
              onNotifications ? "border-[#9A7D43] bg-[#1F1F22]" : "border-[#3E3423]/90"
            }`}
          >
            <GoldBellIcon className="size-4" />
            {/* Unread marker is noise while you're reading the list. */}
            {!onNotifications && (
              <span className="absolute top-2 right-2 size-2 bg-[#EF4444] rounded-full ring-2 ring-[#141416]" />
            )}
          </Link>

          {/* User Account: avatar opens the profile page, chevron the dropdown. */}
          <div ref={menuRef} className="relative flex items-center gap-0.5">
            <Link
              href="/admin-profile"
              prefetch={false}
              aria-label="Your profile"
              className="rounded-full p-1 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <div className="size-10 rounded-full bg-gradient-to-br from-[#2B123C] to-[#3D1A52] text-white text-xs font-bold ring-2 ring-[#9A7D43]/60 flex items-center justify-center shadow-md overflow-hidden">
                {initials}
              </div>
            </Link>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              onClick={() => setMenuOpen((open) => !open)}
              className="grid size-6 place-items-center rounded-full hover:bg-white/5 transition-colors cursor-pointer"
            >
              <ChevronDown className={`size-4 text-zinc-400 transition-transform duration-200 ${menuOpen ? "rotate-180 text-white" : ""}`} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-3 w-72 rounded-2xl border border-[#333333] bg-[#141416] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-50 animate-fadeIn text-left text-white"
              >
                <div className="flex items-center gap-3 rounded-xl border border-[#262626] bg-[#1F1F22] px-3 py-3">
                  <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-[#2B123C] to-[#3D1A52] text-sm font-bold text-white ring-2 ring-[#9A7D43]">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-[#E5C158] font-semibold">{roleLabel}</p>
                  </div>
                </div>

                <div className="my-1.5 h-px bg-[#262626]" />
                
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-300">
                    <Mail className="size-4 text-zinc-400" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-300">
                    <Building2 className="size-4 text-zinc-400" />
                    <span className="truncate">{roleLabel}</span>
                  </div>
                </div>

                <div className="my-1.5 h-px bg-[#262626]" />

                <Link
                  href="/admin-profile"
                  prefetch={false}
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
                >
                  <UserRound className="size-4 text-zinc-400" /> Your profile
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => logout()}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="size-4" /> Sign out
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="lg:hidden grid size-10 place-items-center rounded-xl bg-[#141416] border border-[#3E3423] text-zinc-300 hover:text-white cursor-pointer"
          >
            {mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>

        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="lg:hidden border-t border-neutral-900 bg-[#0C0C0E] px-4 py-4 space-y-2 animate-fadeIn">
          {adminNavItems.map((item) => {
            const isActive =
              item.href === "/admin-dashboard"
                ? pathname === "/admin-dashboard" || pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? "bg-[#24211A] text-white border border-[#9A7D43]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {item.isOverview ? (
                  <OverviewHomeIcon className={`size-4 ${isActive ? "text-white" : "text-zinc-400"}`} />
                ) : (
                  <ChartLineIcon className={`size-4 ${isActive ? "text-[#E5C158]" : "text-zinc-400"}`} />
                )}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}

export default AdminDashboardNavbar;

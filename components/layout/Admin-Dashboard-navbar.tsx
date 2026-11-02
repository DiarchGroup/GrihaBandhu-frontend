"use client";

import { UnreadBadge } from "@/features/account/notifications";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  Mail,
  Building2,
  UserRound,
  ShieldCheck,
} from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import { getRoleFromUser } from "@/lib/roles";
import AccountRow from "./AccountRow";

function OverviewHomeIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
      <path d="M8 1.75L1.75 6.75V14.25C1.75 14.6642 2.08579 15 2.5 15H6.25V10.5H9.75V15H13.5C13.9142 15 14.25 14.6642 14.25 14.25V6.75L8 1.75Z" />
    </svg>
  );
}

function ChartLineIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M2.5 12.5L6.5 7.5L9.5 10.5L13.5 4.5" />
      <path d="M10.5 4.5H13.5V7.5" />
    </svg>
  );
}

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

export type NavItem = { label: string; href: string; isOverview?: boolean };
type Variant =
  | "platformadmin" // System-wide superadmin authority
  | "orgadmin" // Organization-wide management & configuration
  | "projectmanager" // Project-level orchestration & management
  | "engineerconsultant" // Technical inspection & approvals sign-off
  | "architectdesigner" // Floor plans, 2D/3D drawings & design revisions
  | "sitesupervisor" // On-site logging, progress & milestone updates
  | "finance"; // Finance and payments management

// Defines role-specific navbar configurations, navigation links, and feature access across all portal sections.
const VARIANTS: Record<
  Variant,
  {
    items: NavItem[];
    roleLabel: string;
    roleValue?: string;
    initials: string;
    // Notifications bell — org-admin only; the others have no such section.
    extras: boolean;
    profileHref: string;
  }
> = {
  orgadmin: {
    items: [
      { label: "Overview", href: "/orgadmin-dashboard", isOverview: true },
      { label: "Projects", href: "/orgadmin-projects" },
      { label: "Materials", href: "/orgadmin-materials" },
      { label: "Payment", href: "/orgadmin-payments" },
      { label: "Document", href: "/orgadmin-documents" },
      { label: "Teams", href: "/orgadmin-team" },
      { label: "Contractor planning", href: "/account-contractors" },
      { label: "Settings", href: "/orgadmin-settings" },
    ],
    // Resolved per-user; the others are fixed strings.
    roleLabel: "Access Role",
    initials: "AD",
    extras: true,
    profileHref: "/orgadmin-profile",
  },
  projectmanager: {
    items: [
      { label: "Overview", href: "/pm-dashboard", isOverview: true },
      { label: "Projects", href: "/pm-projects" },
    ],
    // getRoleFromUser would read "member" for a PM, not their project role.
    roleLabel: "Project Role",
    roleValue: "Project Manager",
    initials: "PM",
    extras: false,
    profileHref: "/pm-profile",
  },
  finance: {
    items: [
      { label: "Overview", href: "/finance-dashboard", isOverview: true },
      { label: "Payments", href: "/finance-payments" },
    ],
    roleLabel: "Project Role",
    roleValue: "Finance User",
    initials: "FU",
    extras: false,
    profileHref: "/finance-profile",
  },
  platformadmin: {
    items: [
      { label: "Overview", href: "/platformadmin-overview", isOverview: true },
      { label: "Enquiry intake", href: "/platformadmin-intake" },
      { label: "Franchise enquiries", href: "/platformadmin-franchise" },
      { label: "Service packages", href: "/platformadmin-packages" },
      { label: "Privacy requests", href: "/platformadmin-privacy" },
      { label: "Operational readiness", href: "/account-operations" },
      { label: "Materials", href: "/platformadmin-materials" },
    ],
    roleLabel: "Access Role",
    roleValue: "Platform Admin",
    initials: "PA",
    extras: false,
    profileHref: "/platformadmin-profile",
  },
  sitesupervisor: {
    items: [
      { label: "Overview", href: "/sitesv-dashboard", isOverview: true },
      { label: "Sites", href: "/sitesv-sites" },
    ],
    // Same reason as the PM: the org role reads "member", not the project role.
    roleLabel: "Project Role",
    roleValue: "Site Supervisor",
    initials: "SS",
    extras: false,
    profileHref: "/sitesv-profile",
  },
  architectdesigner: {
    // Drawings only — the permission set carries no camera, BOQ or milestones.
    items: [
      { label: "Overview", href: "/design-dashboard", isOverview: true },
      { label: "Drawings", href: "/design-projects" },
    ],
    roleLabel: "Project Role",
    roleValue: "Architect/Designer",
    // "AD" is the orgadmin fallback; keep the two distinguishable.
    initials: "AR",
    extras: false,
    profileHref: "/design-profile",
  },
  engineerconsultant: {
    // Review-and-approve: drawings and BOQ, with no write to either.
    items: [
      { label: "Overview", href: "/engg-dashboard", isOverview: true },
      { label: "Reviews", href: "/engg-projects" },
    ],
    roleLabel: "Project Role",
    roleValue: "Engineer/Consultant",
    initials: "EC",
    extras: false,
    profileHref: "/engg-profile",
  },
};

const PILL_BASE =
  "flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 select-none";
const PILL_ON =
  "bg-[#24211A] text-white border border-[#9A7D43] shadow-[0_0_15px_rgba(201,162,77,0.30)]";
const PILL_OFF =
  "text-zinc-300 hover:text-white hover:bg-white/5 border border-transparent";
const ROW_BASE =
  "flex items-center gap-2 min-h-[37px] px-2 rounded-lg text-[11px] font-bold tracking-[0.02em] transition-colors";
const AVATAR =
  "size-10 rounded-full bg-gradient-to-br from-[#2B123C] to-[#3D1A52] text-white text-xs font-bold ring-2 ring-[#9A7D43]/60 flex items-center justify-center shadow-md overflow-hidden";

// Serves every section; they differ only in links and a few hrefs.
function AdminDashboardNavbar({
  user,
  variant = "orgadmin",
}: {
  user: SessionUser;
  variant?: Variant;
}) {
  const pathname = usePathname();
  const {
    items,
    roleLabel,
    roleValue,
    initials: fallbackInitials,
    extras,
    profileHref,
  } = VARIANTS[variant];
  const homeHref = items[0].href;

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || fallbackInitials;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const onNotifications = pathname.startsWith("/orgadmin-notifications");

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Orgadmin overview also owns "/"; the other sections have no such route.
  const isActive = (item: NavItem) =>
    item.href === homeHref
      ? pathname === homeHref || (extras && pathname === "/")
      : pathname.startsWith(item.href);

  // Same icon pair in the pill bar and the mobile menu, at different sizes.
  const navIcon = (item: NavItem, on: boolean, size: string) =>
    item.isOverview ? (
      <OverviewHomeIcon
        className={`${size} shrink-0 ${on ? "text-white" : "text-zinc-400"}`}
      />
    ) : (
      <ChartLineIcon
        className={`${size} shrink-0 ${on ? "text-[#E5C158]" : "text-zinc-400"}`}
      />
    );

  const avatar = <div className={AVATAR}>{initials}</div>;

  return (
    <header className="sticky top-0 z-50 w-full bg-[#070707] text-white border-b border-neutral-900/80">
      <div className="mx-auto max-w-[1440px] h-[76px] px-4 sm:px-6 lg:px-8 flex items-center justify-between relative">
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

        <div className="flex items-center gap-3 sm:gap-4 shrink-0 ml-auto">
          <div
            className={`${variant === "platformadmin" ? "hidden 2xl:flex" : "hidden lg:flex"} items-center justify-center relative`}
          >
            <div className="absolute inset-0 bg-[#C9A24D]/20 blur-2xl rounded-full pointer-events-none" />
            <nav className="relative flex items-center gap-1.5 p-1.5 rounded-full bg-[#141416] border border-[#3E3423]/90 shadow-[0_0_40px_rgba(201,162,77,0.22)]">
              {items.map((item) => {
                const on = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    scroll={false}
                    className={`${PILL_BASE} ${on ? PILL_ON : PILL_OFF}`}
                  >
                    {navIcon(item, on, "size-3.5")}
                    <span className="leading-none">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {extras && (
            <Link
              href="/account-notifications"
              scroll={false}
              aria-label="Notifications"
              title="Notifications"
              aria-current={onNotifications ? "page" : undefined}
              className={`relative grid size-10 place-items-center rounded-xl bg-[#141416] border text-[#E5C158] hover:bg-[#1F1F22] hover:border-[#9A7D43] transition-all cursor-pointer shadow-[0_0_15px_rgba(201,162,77,0.15)] ${
                onNotifications
                  ? "border-[#9A7D43] bg-[#1F1F22]"
                  : "border-[#3E3423]/90"
              }`}
            >
              <GoldBellIcon className="size-4" />
              {/* Unread dot is noise while reading the list. */}
              <UnreadBadge />
            </Link>
          )}

          <div ref={menuRef} className="relative flex items-center gap-0.5">
            <Link
              href={profileHref}
              scroll={false}
              aria-label="Your profile"
              className="rounded-full p-1 hover:bg-white/5 transition-colors cursor-pointer"
            >
              {avatar}
            </Link>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              onClick={() => setMenuOpen((open) => !open)}
              className="grid size-6 place-items-center rounded-full hover:bg-white/5 transition-colors cursor-pointer"
            >
              <ChevronDown
                className={`size-4 text-zinc-400 transition-transform duration-200 ${menuOpen ? "rotate-180 text-white" : ""}`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2.5 w-[276px] rounded-[14px] border border-[#D8C08D]/30 bg-[#180F1E]/97 p-2 grid gap-[3px] shadow-[0_18px_45px_rgba(0,0,0,0.25)] z-50 animate-fadeIn text-left backdrop-blur-sm"
              >
                <AccountRow
                  icon={<Mail size={15} className="shrink-0" />}
                  label="User ID"
                  value={user.email}
                />
                <AccountRow
                  icon={
                    variant === "platformadmin" ? (
                      <ShieldCheck size={15} className="shrink-0" />
                    ) : (
                      <Building2 size={15} className="shrink-0" />
                    )
                  }
                  label={roleLabel}
                  value={roleValue ?? getRoleFromUser(user)}
                />

                {/* Below lg the pill bar is hidden, so links live here. */}
                <div
                  className={`${variant === "platformadmin" ? "2xl:hidden" : "lg:hidden"} grid gap-[3px]`}
                >
                  {items.map((item) => {
                    const on = isActive(item);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        scroll={false}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`${ROW_BASE} ${on ? "bg-white/10 text-white" : "text-white/90 hover:bg-white/10"}`}
                      >
                        {navIcon(item, on, "size-4")}
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <Link
                  href={profileHref}
                  scroll={false}
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className={`${ROW_BASE} text-white/90 hover:bg-white/10`}
                >
                  <UserRound size={15} className="shrink-0" /> Your profile
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => logout()}
                  className="w-full flex items-center gap-2 min-h-[37px] px-2 rounded-lg text-[10px] font-extrabold tracking-[0.04em] text-[#F2B5AD] hover:bg-white/10 transition-colors cursor-pointer"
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

export default AdminDashboardNavbar;

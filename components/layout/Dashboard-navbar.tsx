"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Building2, Mail, LogOut, Home, TrendingUp, CreditCard, FileText, Users, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import { getRoleFromUser } from "@/lib/roles";

const adminNavLinks = [
  { href: "/admin-dashboard", label: "Overview", icon: Home },
  { href: "/admin-projects", label: "Projects", icon: TrendingUp },
  { href: "/admin-payments", label: "Payment", icon: CreditCard },
  { href: "/admin-documents", label: "Document", icon: FileText },
  { href: "/admin-team", label: "Teams", icon: Users },
  { href: "/admin-settings", label: "Settings", icon: Settings },
];

export default function DashboardNavbar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const role = getRoleFromUser(user);

  const initials =
    user?.name?.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "AD";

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
    <header className="h-[68px] bg-white border-b border-[#E5E7EB] flex items-center justify-between px-3 sm:px-4 lg:px-5 shrink-0 z-30 relative">
      {/* Left: Brand Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <Link
          href={role === "PLATFORM_ADMIN" ? "/admin-dashboard" : "/dashboard"}
          className="flex items-center gap-2 select-none hover:opacity-90 transition-opacity"
        >
          <img
            src="/grihabandhu-blue-gold-logo.png"
            alt="Griha Bandhu"
            className="h-8 sm:h-9 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Right Group: Floating White Nav Pill + Bell + User Profile */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0 ml-auto z-20">
        {/* White Navigation Pill Bar */}
        <nav className="hidden md:flex items-center gap-1.5 bg-white rounded-2xl p-1.5 border border-[#E5E7EB] shadow-sm max-w-full overflow-x-auto scrollbar-none">
          {adminNavLinks.map((link) => {
            const Icon = link.icon;
            const active =
              pathname === link.href ||
              (link.href === "/admin-dashboard" && (pathname === "/" || pathname === "/dashboard"));

            return (
              <Link
                key={link.href}
                href={link.href}
                className={
                  active
                    ? "bg-[#D9822B] text-white rounded-xl px-4 py-2 text-xs font-semibold flex items-center gap-2 shadow-sm transition-all select-none"
                    : "text-[#374151] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2 transition-all select-none"
                }
              >
                {link.label === "Overview" && active ? (
                  <svg className="size-4 shrink-0 fill-white" viewBox="0 0 24 24">
                    <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                  </svg>
                ) : (
                  <Icon className={active ? "size-4 text-white" : "size-4 text-[#4B5563]"} strokeWidth={1.75} />
                )}
                <span className={active ? "text-white font-semibold text-xs" : "text-[#374151] font-medium text-xs"}>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Notification Bell */}
        <button
          type="button"
          aria-label="Notifications"
          className="size-10 rounded-xl bg-[#F5EEFE] hover:bg-[#E9D5FF] text-[#7C3AED] grid place-items-center transition-colors cursor-pointer relative shrink-0"
        >
          <Bell className="size-5 text-[#7C3AED]" />
        </button>

        {/* User Profile Avatar with Chevron */}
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
              className={`size-3.5 text-[#4B5563] transition-transform duration-200 ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#E5E7EB] bg-white p-2 shadow-[0_20px_50px_rgba(0,0,0,0.12)] z-50 animate-fadeIn"
            >
              <div className="flex items-center gap-3 rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] px-3 py-3">
                <div className="size-10 rounded-full bg-[#1F2937] text-white flex items-center justify-center text-sm font-bold shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111827] truncate">{user.name}</p>
                  <p className="text-xs text-[#6B7280] font-medium">{roleLabel}</p>
                </div>
              </div>

              <div className="my-1 h-px bg-[#E5E7EB]" />
              <InfoRow icon={<Mail className="size-4 text-[#6B7280]" />} label="Email" value={user.email} />
              <InfoRow icon={<Building2 className="size-4 text-[#6B7280]" />} label="Access" value={roleLabel} badge />

              <div className="my-1 h-px bg-[#E5E7EB]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => logout()}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
              >
                <LogOut className="size-4" /> Sign out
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

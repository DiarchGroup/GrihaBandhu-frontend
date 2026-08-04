"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Building2, Mail, LogOut, Home, Palette, Box, CreditCard, Video, Brain, Calculator } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import { getRoleFromUser } from "@/lib/roles";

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
    <header className="h-[68px] bg-white border-b border-[#E5E7EB] flex items-center justify-between px-4 sm:px-6 shrink-0 z-30 relative">
      {/* Left: Brand Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <Link
          href="/dashboard"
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
          {navLinks.map((link) => {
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
                    ? "bg-[#613689] text-white rounded-full px-4 py-1.5 text-xs font-medium flex items-center gap-2 shadow-inner border border-white/25 transition-all select-none"
                    : "text-white hover:bg-white/15 rounded-full px-3.5 py-1.5 text-xs font-medium flex items-center gap-2 transition-all select-none"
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
              {/* Mobile Only Links inside Dropdown since pill nav hides on small screens */}
              <div className="xl:hidden">
                 {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#4B5563] hover:bg-[#F3F4F6] transition-colors"
                    >
                      <link.icon className="size-4" /> {link.label}
                    </Link>
                 ))}
                 <div className="my-1 h-px bg-[#E5E7EB]" />
              </div>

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

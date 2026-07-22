"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, LayoutDashboard, Loader2, LogOut, Settings } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";

export default function DashboardNavbar({ user }: { user: SessionUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const initials = user?.name
    ? user.name.trim().split(/\s+/).map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "RO";

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to log out");
      window.location.href = "/login";
    } catch (error) {
      console.error("Logout error", error);
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="h-[60px] bg-white border-b border-[#E5E7EB] flex items-center pl-16 pr-4 sm:px-6 gap-4 shrink-0 z-30">

      {/* Right: Actions + User */}
      <div className="flex items-center gap-2 ml-auto">
        {/* Notification Bell */}
        <button className="relative size-9 grid place-items-center rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] transition-colors cursor-pointer">
          <Bell className="size-4 text-[#6B7280]" />
          <span className="absolute top-1.5 right-1.5 size-2 bg-[#EF4444] rounded-full border border-white" />
        </button>

        {/* User account dropdown */}
        <div ref={menuRef} className="relative border-l border-[#E5E7EB] pl-3">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-xl px-1.5 py-1 text-left hover:bg-[#F7F2E8] transition-colors cursor-pointer group"
          >
            <span className="grid size-8 place-items-center rounded-full bg-[#2B123C] text-[11px] font-bold text-white select-none">
              {initials}
            </span>
            <span className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-[#111111] leading-tight">{user.name}</span>
              <span className="text-[9px] text-[#9CA3AF] font-semibold leading-tight">Project Owner</span>
            </span>
            <ChevronDown className={`size-3.5 text-[#9CA3AF] hidden sm:block transition-transform ${menuOpen ? "rotate-180" : ""}`} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#E7DDCF] bg-white p-1.5 shadow-[0_22px_60px_rgba(43,18,60,0.16)] z-50 animate-fadeIn"
            >
              <div className="flex items-center gap-3 rounded-xl border border-[#E7DDCF] bg-[#FFFCF6] px-3 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#2B123C] text-xs font-bold text-white">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#111111]">{user.name}</p>
                  <p className="truncate text-[10px] text-[#6B7280]">{user.email}</p>
                </div>
              </div>

              <div className="mt-1 space-y-0.5">
                <Link
                  href="/dashboard"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-[#111111] hover:bg-[#F7F2E8] transition-colors"
                >
                  <span className="grid size-7 place-items-center rounded-lg bg-[#F1E9F4] text-[#2B123C]">
                    <LayoutDashboard className="size-4" />
                  </span>
                  Dashboard
                </Link>
                <Link
                  href="/settings"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-[#111111] hover:bg-[#F7F2E8] transition-colors"
                >
                  <span className="grid size-7 place-items-center rounded-lg bg-[#F1E9F4] text-[#2B123C]">
                    <Settings className="size-4" />
                  </span>
                  Settings
                </Link>
                <div className="my-1 border-t border-[#E7DDCF]" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-[#B42318] hover:bg-[#FFF4F2] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <span className="grid size-7 place-items-center rounded-lg bg-[#FFF1EF] text-[#B42318]">
                    {isLoggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
                  </span>
                  {isLoggingOut ? "Logging out…" : "Logout"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

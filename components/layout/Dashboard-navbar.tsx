"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Building2, Mail, LogOut } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";
import { logout } from "@/lib/logout";
import { getRoleFromUser } from "@/lib/roles";

export default function DashboardNavbar({ user }: { user: SessionUser }) {
  const role = getRoleFromUser(user);
  const initials =
    user?.name?.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "RO";
  const roleLabel = role;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  return (
    <header className="h-[60px] bg-white border-b border-[#E5E7EB] flex items-center pl-16 pr-4 sm:px-6 gap-4 shrink-0 z-30">
      <div className="flex items-center gap-2 ml-auto">
        <button className="relative size-9 grid place-items-center rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] transition-colors cursor-pointer">
          <Bell className="size-4 text-[#6B7280]" />
          <span className="absolute top-1.5 right-1.5 size-2 bg-[#EF4444] rounded-full border border-white" />
        </button>

        <div ref={menuRef} className="relative border-l border-[#E5E7EB] pl-3">
          <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen}
            className="flex items-center gap-2 cursor-pointer group">
            <span className="grid size-8 place-items-center rounded-full bg-[#111111] text-[11px] font-bold text-white select-none">{initials}</span>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-[#111111] leading-tight">{user.name}</span>
              <span className="text-[9px] text-[#9CA3AF] font-semibold leading-tight">{roleLabel}</span>
            </div>
            <ChevronDown className={`size-3.5 text-[#9CA3AF] hidden sm:block transition-transform ${menuOpen ? "rotate-180" : ""}`} />
          </button>

          {menuOpen && (
            <div role="menu" className="absolute right-0 top-[calc(100%+10px)] w-72 rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_12px_32px_-8px_rgba(17,17,17,0.18)] p-2 z-50">
              <div className="flex items-center gap-3 px-3 py-3">
                <span className="grid size-10 place-items-center rounded-full bg-[#111111] text-sm font-bold text-white select-none">{initials}</span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111111] truncate">{user.name}</p>
                  <p className="text-[11px] text-[#9CA3AF] font-semibold">{roleLabel}</p>
                </div>
              </div>

              <div className="my-1 h-px bg-[#F0F1F3]" />
              <InfoRow icon={<Mail className="size-4 text-[#6B7280]" />} label="Email" value={user.email} />
              <InfoRow icon={<Building2 className="size-4 text-[#6B7280]" />} label="Access" value={roleLabel} badge />

              <div className="my-1 h-px bg-[#F0F1F3]" />
              <button type="button" role="menuitem" onClick={() => logout()}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#EF4444] hover:bg-[#FEF2F2] transition-colors cursor-pointer">
                <LogOut className="size-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function InfoRow({ icon, label, value, mono, badge }: {
  icon: React.ReactNode; label: string; value: string; mono?: boolean; badge?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2">
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">{label}</p>
        {badge ? (
          <span className="inline-block mt-0.5 rounded-md bg-[#F0FDF4] px-1.5 py-0.5 text-[11px] font-bold text-[#16A34A]">{value}</span>
        ) : (
          <p className={`text-[13px] text-[#111111] truncate ${mono ? "font-mono" : "font-semibold"}`}>{value}</p>
        )}
      </div>
    </div>
  );
}

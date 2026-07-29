"use client";

import {
  Home, LayoutDashboard, LayoutGrid, CreditCard, FileText, Users, Settings,
  Menu, X, ChevronLeft, ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: typeof Home; badge?: string };
const nav: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/admin-dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin-projects", label: "Projects", icon: LayoutGrid },
  { href: "/admin-payments", label: "Payments", icon: CreditCard },
  { href: "/admin-documents", label: "Documents", icon: FileText },
  { href: "/admin-team", label: "Team", icon: Users },
  { href: "/admin-settings", label: "Settings", icon: Settings },
];

type AdminUser = { name: string; email: string };

export function AdminSidebar({ user }: { user?: AdminUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Open menu"
        className="lg:hidden fixed top-3 left-3 z-50 grid size-9 place-items-center rounded-sm border border-[#E5E7EB] bg-white shadow-sm text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer">
        <Menu className="size-5" />
      </button>

      {open && (
        <div onClick={() => setOpen(false)} aria-hidden="true"
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] animate-fadeIn" />
      )}

      <aside
        className={cn(
          "portal-sidebar relative bg-white border-r border-[#E9E1EC] flex flex-col",
          collapsed ? "lg:w-[68px]" : "lg:w-[200px] xl:w-[216px]",
          "lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:transition-[width] lg:duration-300",
          "fixed inset-y-0 left-0 z-50 w-[240px] h-screen transition-transform duration-300 ease-out lg:transition-none",
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:shadow-none"
        )}
      >
        <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:grid absolute right-0 top-[34px] translate-x-1/2 -translate-y-1/2 z-30 size-7 place-items-center rounded-sm border border-[#E5E7EB] bg-white text-zinc-500 shadow-sm hover:bg-zinc-50 hover:text-zinc-800 transition-colors cursor-pointer">
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>

        <div className={cn("relative flex items-center justify-center border-b border-[#E5E7EB] shrink-0 h-15", collapsed ? "lg:px-2 px-4" : "px-4")}>
          <Link href="/admin-dashboard" aria-label="Go to dashboard" className="flex items-center justify-center w-full min-w-0">
            <img src="/grihabandhu-blue-gold-logo.png" alt="GrihaBandhu"
              className={cn(
                "object-contain transition-all duration-300",
                collapsed ? "h-5 w-auto" : "w-auto max-w-full max-h-6"
              )} />
          </Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu"
            className="lg:hidden absolute right-3 top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-sm text-zinc-500 hover:bg-zinc-100 transition-colors cursor-pointer">
            <X className="size-[18px]" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto scrollbar-none">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined}
                className={cn(
                  "portal-side-link relative flex items-center gap-3 rounded-lg px-4 py-2.5 text-[13px] transition-all duration-150 select-none group",
                  collapsed && "lg:justify-center lg:px-0",
                  active
                    ? "is-active bg-[#2B123C] text-white font-semibold shadow-[0_5px_14px_rgba(43,18,60,0.18)]"
                    : "text-slate-600 font-medium hover:bg-[#F8F4FA] hover:text-[#2B123C]"
                )}>
                <Icon className={cn(
                  "shrink-0 transition-colors",
                  collapsed ? "size-[22px]" : "size-[20px]",
                  active ? "text-white" : "text-slate-400 group-hover:text-slate-600"
                )} />
                <span className={cn("truncate flex-1 leading-none", active ? "text-white" : "text-inherit", collapsed && "lg:hidden")}>{item.label}</span>
                {item.badge && (
                  <span className={cn(
                    "shrink-0 rounded-sm bg-[#FDEDD9] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#B45309]",
                    collapsed && "lg:hidden"
                  )}>
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

export default AdminSidebar;

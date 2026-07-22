"use client";

import {
  LayoutDashboard,
  Sparkles,
  Crown,
  Home,
  DraftingCompass,
  Boxes,
  CircleDollarSign,
  Camera,
  ClipboardList,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const portalNav: {
  href: string;
  label: string;
  icon: typeof Home;
  badge?: string;
}[] = [
    { href: "/", label: "Home", icon: Home },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/designs", label: "Designs", icon: DraftingCompass },
    { href: "/materials", label: "Material Hub", icon: Boxes },
    { href: "/payments", label: "Payments", icon: CircleDollarSign },
    { href: "/live-monitor", label: "Live Monitor", icon: Camera },
    { href: "/ai-planner", label: "AI Planner", icon: Sparkles, badge: "NEW" },
    { href: "/boq", label: "BOQ Estimator", icon: ClipboardList },

  ];

type PortalUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  project_id: string;
};

export function PortalSidebar({ user }: { user?: PortalUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Prevent background scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Mobile hamburger trigger (hidden on lg+) */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="lg:hidden fixed top-3 left-3 z-50 grid size-9 place-items-center rounded-xl border border-[#E5E7EB] bg-white shadow-sm text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
      >
        <Menu className="size-5" />
      </button>

      {/* Mobile backdrop */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] animate-fadeIn"
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "relative bg-white border-r border-[#E5E7EB] flex flex-col",
          // Desktop: static column in the flex layout — width depends on collapsed state
          collapsed ? "lg:w-[72px]" : "lg:w-[220px] xl:w-[240px]",
          "lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:transition-[width] lg:duration-300",
          // Mobile: off-canvas drawer
          "fixed inset-y-0 left-0 z-50 w-[260px] h-screen transition-transform duration-300 ease-out lg:transition-none",
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:shadow-none"
        )}
      >

        {/* Collapse toggle — floats on the right border, near the top (desktop only) */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:grid absolute right-0 top-[30px] translate-x-1/2 -translate-y-1/2 z-30 size-7 place-items-center rounded-full border border-[#E5E7EB] bg-white text-zinc-500 shadow-sm hover:bg-zinc-50 hover:text-zinc-800 transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>

        {/* Logo Area */}
        <div className={cn("relative flex items-center h-[60px] border-b border-[#E5E7EB] shrink-0", collapsed ? "lg:px-2 px-5" : "px-5")}>
          <Link href="/" aria-label="Go to home" className="mx-auto flex items-center">
            <img
              src="/grihabandhu-blue-gold-logo.png"
              alt="GrihaBandhu"
              className={cn(
                "w-auto object-contain transition-all duration-300",
                collapsed ? "h-7" : "h-8"
              )}
            />
          </Link>
          {/* Close button (mobile only) */}
          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="lg:hidden absolute right-3 top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="size-[18px]" />
          </button>
        </div>


        {/* Navigation Items */}
        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto scrollbar-none">
          {portalNav.map((item, idx) => {
            const Icon = item.icon;
            // Unique key using href + index since some hrefs repeat for placeholder items
            const active = pathname === item.href;

            return (
              <Link
                key={`${item.href}-${idx}`}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-sm text-[12.5px] font-medium transition-all duration-150 select-none group",
                  collapsed && "lg:justify-center lg:px-0",
                  active
                    ? "bg-[#2B123C] text-white font-semibold shadow-[0_5px_14px_rgba(43,18,60,0.18)]"
                    : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                )}
              >
                <Icon
                  className={cn(
                    "shrink-0 transition-all",
                    collapsed ? "size-[20px]" : "size-[15px]",
                    active ? "text-white" : "text-zinc-400 group-hover:text-zinc-600"
                  )}
                />
                <span className={cn("truncate flex-1 leading-relaxed", active && "text-white", collapsed && "lg:hidden")}>{item.label}</span>
                {item.badge && (
                  <span className={cn("text-[8px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-md uppercase tracking-wide shrink-0", collapsed && "lg:hidden")}>
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Upgrade to Pro Card */}
        <div className={cn("px-2.5 pb-2 shrink-0", collapsed && "lg:hidden")}>
          <div className="bg-zinc-50 border border-zinc-100 rounded-sm p-4">
            <p className="text-zinc-900 text-[12px] font-bold leading-tight">Upgrade to Pro</p>
            <p className="text-zinc-500 text-[10px] mt-1 mb-3 leading-relaxed">
              Unlock advanced analytics, custom reports and more.
            </p>
            <Link href="/pricing" style={{ color: "#ffffff" }} className="w-full flex items-center justify-center gap-1.5 bg-[#2B123C] hover:bg-[#3D1A52] text-white text-[11px] font-bold py-2 rounded-sm transition-colors cursor-pointer">
              <Crown className="size-3.5 text-white" />
              Upgrade Now
            </Link>
          </div>
        </div>

        {/* Brand footer */}
        <div className={cn("px-5 py-2 text-[10px] text-zinc-400 font-medium tracking-wide", collapsed && "lg:hidden")}>
          <span>Grihabandhu Portal v0.1</span>
        </div>

      </aside>
    </>
  );
}

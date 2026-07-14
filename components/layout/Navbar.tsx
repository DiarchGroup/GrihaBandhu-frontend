"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, ShieldCheck, X, Search, Bell, ChevronDown, LogOut, LayoutDashboard, Settings } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

const navLinks = [
  ["Features", "/#features"],
  // ["Pricing", "/#pricing"],
  ["Franchise", "/#franchise"],
  ["Reviews", "/#testimonials"],
  ["Contact", "/#contact"],
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const router = useRouter();
  const pathname = usePathname();
  const [activeSection, setActiveSection] = useState<string>("features");

  // Scroll listener to toggle navbar size and position dynamically
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll-based active section tracking
  useEffect(() => {
    if (pathname !== "/") return;
    const sectionIds = ["features", "pricing", "franchise", "testimonials", "contact"];

    const getActiveSection = () => {
      const scrollY = window.scrollY + window.innerHeight * 0.35;
      let current = sectionIds[0];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    getActiveSection();
    window.addEventListener("scroll", getActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", getActiveSection);
  }, [pathname]);

  const { data: user, isLoading } = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) return null;
      return res.json();
    },
    retry: false
  });

  // Smooth-scroll to an in-page section and set a clean hash.
  // Avoids the Next.js <Link> behaviour of appending fragments (e.g. /#a#b).
  const handleSectionNav = (e: React.MouseEvent, href: string) => {
    const sectionId = href.replace("/#", "");
    if (pathname === "/") {
      e.preventDefault();
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        history.replaceState(null, "", `/#${sectionId}`);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.refresh();
      window.location.href = "/";
    } catch (e) {
      console.error("Logout error", e);
    }
  };

  return (
    <header className={`fixed left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-7xl border border-black/[0.06] bg-white/75 backdrop-blur-lg shadow-[0_8px_30px_rgba(0,0,0,0.05)] rounded-xl sm:rounded-2xl flex items-center px-3 sm:px-4 lg:px-6 transition-all duration-300 ${scrolled ? "top-1.5 sm:top-2 h-12 sm:h-[60px]" : "top-2.5 sm:top-3.5 h-[52px] sm:h-[68px]"
      }`}>
      <div className="w-full flex items-center justify-between h-full relative">

        {/* Logo on Left & Vertical Separator */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/" className="select-none hover:opacity-90 transition-opacity shrink-0">
            <img
              src="logo.png"
              alt="Griha Bandhu"
              className={`w-auto object-contain transition-all duration-300 ${scrolled ? "h-6 sm:h-8 xl:h-9" : "h-7 sm:h-10 xl:h-11"
                }`}
            />
          </Link>
          <span className="h-4 w-px bg-neutral-200 hidden lg:inline" />
        </div>

        {/* Center Nav Links */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-5 justify-center h-full mx-3 flex-1">
          {navLinks.map(([label, href]) => {
            const sectionId = href.replace("/#", "");
            const isActive =
              pathname === "/"
                ? activeSection === sectionId
                : pathname === href;
            return (
              <div key={label} className="relative flex items-center h-full shrink-0">
                <Link
                  href={href}
                  onClick={(e) => handleSectionNav(e, href)}
                  className={`font-satoshi text-[9px] xl:text-[11px] font-bold transition-all uppercase tracking-[0.08em] py-1.5 ${isActive ? "text-[#111111]" : "text-[#5F6368] hover:text-[#111111]"
                    }`}
                >
                  {label}
                </Link>
                {isActive && (
                  <div className="absolute bottom-4 left-0 right-0 h-[2px] bg-[#111111] rounded-full animate-fadeIn" />
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Side Actions */}
        <div className="hidden lg:flex items-center gap-1.5 xl:gap-3.5 shrink-0">

          {/* Notifications Button */}
          <button
            className="p-1.5 hover:bg-neutral-100/80 rounded-full transition-all text-[#6B7280] hover:text-[#111111] relative cursor-pointer"
            title="Notifications"
          >
            <Bell className="size-5" />
            <span className="absolute top-1 right-1 size-1.5 bg-[#555555] rounded-full ring-1 ring-white" />
          </button>

          {/* Avatar Dropdown */}
          {isLoading ? (
            <span className="text-[10px] text-[#5F6368]/45 font-mono">...</span>
          ) : user ? (
            <div className="relative">
              <button
                onClick={() => setAvatarMenuOpen(!avatarMenuOpen)}
                className="flex items-center gap-1 hover:bg-neutral-100/80 p-1 rounded-xl transition-all cursor-pointer select-none"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0B3B25] to-[#0d472c] text-white flex items-center justify-center text-sm font-bold font-mono ring-2 ring-white shadow-sm">
                  {user.name.split(" ").map((n: string) => n[0]).join("")}
                </div>
                <span className="text-sm font-bold text-[#5F6368] hidden xl:inline-block">
                  {user.name.split(" ")[0]}
                </span>
                <ChevronDown className={`size-3.5 text-[#6B7280] transition-transform duration-200 ${avatarMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {avatarMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#ECECEC] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.14)] p-1.5 z-50 animate-fadeIn text-left overflow-hidden">

                  {/* User identity block */}
                  <div className="relative flex items-center gap-2.5 px-2.5 py-2 mb-0.5 rounded-xl bg-gradient-to-br from-[#F5EBD8]/50 to-[#FAFAF8] border border-[#F0EAD9]">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0B3B25] to-[#0d472c] text-white flex items-center justify-center text-sm font-bold font-mono shrink-0 ring-2 ring-white shadow-md">
                      {user.name.split(" ").map((n: string) => n[0]).join("")}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#111111] truncate leading-tight">{user.name}</p>
                      <p className="text-[11px] text-[#6B7280] font-medium truncate">{user.email ?? "Project Owner"}</p>
                    </div>
                  </div>

                  {/* Nav links */}
                  <div className="space-y-0.5">
                    <Link
                      href="/dashboard"
                      onClick={() => setAvatarMenuOpen(false)}
                      className="flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] font-semibold text-[#111111] hover:bg-[#F5F7F5] rounded-lg transition-colors group"
                    >
                      <span className="grid size-7 place-items-center rounded-lg bg-[#F4F4F4] text-[#6B7280] group-hover:bg-[#0B3B25] group-hover:text-white transition-colors">
                        <LayoutDashboard className="size-4" />
                      </span>
                      Dashboard
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setAvatarMenuOpen(false)}
                      className="flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] font-semibold text-[#111111] hover:bg-[#F5F7F5] rounded-lg transition-colors group"
                    >
                      <span className="grid size-7 place-items-center rounded-lg bg-[#F4F4F4] text-[#6B7280] group-hover:bg-[#0B3B25] group-hover:text-white transition-colors">
                        <Settings className="size-4" />
                      </span>
                      Settings
                    </Link>
                  </div>

                  <div className="h-px bg-[#EFEFEF] mx-1 my-1" />

                  {/* Logout */}
                  <button
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] font-semibold text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer group"
                  >
                    <span className="grid size-7 place-items-center rounded-lg bg-red-50 text-red-500 group-hover:bg-red-500 group-hover:text-white transition-colors">
                      <LogOut className="size-4" />
                    </span>
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {/* Logged Out Actions */}
          {!isLoading && !user && (
            <>
              <Link
                href="/login"
                className="font-satoshi text-xs font-bold text-[#5F6368] hover:text-[#111111] transition-colors uppercase tracking-[0.06em] hidden sm:inline-block"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="font-satoshi text-xs font-bold bg-[#111111] hover:bg-neutral-800 text-[#ffffff] px-4 py-2 rounded-xl transition-all duration-200 shadow-sm uppercase tracking-[0.06em] shrink-0"
                style={{ color: '#ffffff' }}
              >
                Start Building
              </Link>
            </>
          )}

        </div>

        {/* Mobile Menu Toggle & Quick Profile */}
        <div className="lg:hidden flex items-center gap-1.5 sm:gap-2">
          {user && (
            <Link
              href="/dashboard"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-[#0B3B25] to-[#0d472c] flex items-center justify-center text-[10px] sm:text-xs font-bold font-mono ring-2 ring-white shadow-sm shrink-0"
            >
              <span className="text-white">
                {user.name.split(" ").map((n: string) => n[0]).join("")}
              </span>
            </Link>
          )}
          <button
            className="grid size-8 sm:size-10 place-items-center border border-neutral-100 bg-white/50 backdrop-blur-sm text-[#111111] hover:bg-neutral-100 transition-all rounded-lg sm:rounded-xl cursor-pointer"
            type="button"
            aria-label="Menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="size-4 sm:size-5" /> : <Menu className="size-4 sm:size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className={`absolute inset-x-0 border border-black/[0.06] bg-white px-5 py-5 flex flex-col gap-4 shadow-xl lg:hidden rounded-2xl animate-fadeIn z-50 transition-all duration-300 ${scrolled ? "top-12 sm:top-[60px]" : "top-[52px] sm:top-[68px]"
          }`}>
          {/* Profile Section on Top */}
          {user && (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-br from-[#F5EBD8]/40 to-[#FAFAF8] border border-[#F0EAD9]/60">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0B3B25] to-[#0d472c] text-white flex items-center justify-center text-sm font-bold font-mono shrink-0 ring-2 ring-white shadow-sm">
                {user.name.split(" ").map((n: string) => n[0]).join("")}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-extrabold text-[#111111] truncate leading-tight">{user.name}</div>
                <div className="text-[10px] text-[#6B7280] font-bold uppercase tracking-wider mt-0.5">PROJECT OWNER</div>
              </div>
            </div>
          )}

          {/* Mobile Grid Action Tiles */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/dashboard"
              className="flex items-center justify-between px-3.5 py-3 bg-[#FAFAF8] rounded-xl border border-[#E5E7EB] hover:bg-neutral-50 transition-all"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div className="flex items-center gap-2">
                <Bell className="size-4 text-[#6B7280]" />
                <span className="text-xs font-bold text-[#111111]">Alerts</span>
              </div>
              <span className="size-2 bg-[#F3C516] rounded-full animate-pulse" />
            </Link>
            <Link
              href="/settings"
              className="flex items-center justify-between px-3.5 py-3 bg-[#FAFAF8] rounded-xl border border-[#E5E7EB] hover:bg-neutral-50 transition-all"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div className="flex items-center gap-2">
                <Settings className="size-4 text-[#6B7280]" />
                <span className="text-xs font-bold text-[#111111]">Settings</span>
              </div>
              <ChevronDown className="size-3 -rotate-90 text-neutral-400" />
            </Link>
          </div>

          <hr className="border-[#EAEAEA]" />

          {/* Links as hover-active cards */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold uppercase text-[#9CA3AF] tracking-widest px-1 mb-1">Navigation</span>
            {navLinks.map(([label, href]) => (
              <Link
                key={label}
                href={href}
                className="font-satoshi text-xs font-bold uppercase tracking-wider text-[#5F6368] hover:text-[#111111] hover:bg-[#FAFAF8] transition-all px-3 py-2.5 rounded-xl flex items-center justify-between group border border-transparent hover:border-[#E5E7EB]"
                onClick={(e) => { handleSectionNav(e, href); setMobileMenuOpen(false); }}
              >
                <span>{label}</span>
                <ChevronDown className="size-3.5 -rotate-90 text-neutral-300 group-hover:text-[#111111] transition-transform" />
              </Link>
            ))}
          </div>

          <hr className="border-[#EAEAEA]" />

          {/* Action Buttons at Bottom */}
          <div className="flex flex-col gap-2 mt-1">
            {isLoading ? (
              <span className="text-xs text-[#5F6368]/45 text-center font-mono">Loading...</span>
            ) : user ? (
              <>
                <Link
                  href="/dashboard"
                  className="w-full inline-flex items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold uppercase tracking-wider py-3 hover:bg-neutral-50 transition-all text-[#111111]"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Go to Dashboard
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold uppercase tracking-wider py-3 transition-all cursor-pointer"
                >
                  <LogOut className="size-4" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold uppercase tracking-wider py-3 hover:bg-neutral-50 transition-all text-[#111111]"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center rounded-xl bg-[#111111] hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider py-3 transition-all shadow-sm"
                  style={{ color: '#ffffff' }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Start Building
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

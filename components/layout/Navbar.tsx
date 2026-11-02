"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { login } from "@/lib/login";
import { logout } from "@/lib/logout";
import { fetchCurrentUser } from "@/lib/me";
import { homeRouteForUser } from "@/lib/roles";
import { POST_LOGIN_REDIRECT_KEY } from "@/components/auth/PostLoginRedirect";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Packages", href: "/packages" },
  { label: "Projects", href: "/portfolio" },
  { label: "Locations", href: "/locations" },
  { label: "Contact", href: "/contact" },
];

export type MarketingSessionUser = {
  name: string;
  email: string;
  orgRoles?: string[];
  isPlatformAdmin?: boolean;
};

export function toMarketingSessionUser(
  raw: unknown,
): MarketingSessionUser | null {
  if (!raw || typeof raw !== "object") return null;

  const user =
    (raw as { user?: unknown; data?: unknown }).user ??
    (raw as { data?: unknown }).data ??
    raw;
  if (!user || typeof user !== "object") return null;

  const value = user as Record<string, unknown>;
  const email = typeof value.email === "string" ? value.email : "";
  const name =
    typeof value.name === "string" && value.name.trim()
      ? value.name.trim()
      : [value.firstName ?? value.first_name, value.lastName ?? value.last_name]
          .filter(
            (part): part is string =>
              typeof part === "string" && part.trim() !== "",
          )
          .join(" ") || email;
  const rawRoles = value.orgRoles ?? value.org_roles ?? value.roles;
  const orgRoles = Array.isArray(rawRoles)
    ? rawRoles.filter((role): role is string => typeof role === "string")
    : undefined;

  return name || email
    ? {
        name: name || email,
        email,
        orgRoles,
        isPlatformAdmin:
          value.isPlatformAdmin === true || value.is_platform_admin === true,
      }
    : null;
}

export default function Navbar({
  initialUser = null,
}: {
  initialUser?: MarketingSessionUser | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<MarketingSessionUser | null>(initialUser);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const hasLightHero = pathname !== "/" && pathname !== "/services";

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    let cancelled = false;

    // Background validation/refresh if user wasn't supplied via SSR
    if (!initialUser) {
      fetchCurrentUser().then((currentUser) => {
        if (!cancelled) setUser(toMarketingSessionUser(currentUser));
      });
    }

    return () => {
      cancelled = true;
    };
  }, [initialUser]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      )
        setAccountMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  const handleLogin = () => {
    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, "/post-login");
    } catch {
      // Continue when storage is unavailable; the backend still owns sign-in.
    }
    login();
  };

  const dashboardHref = user ? homeRouteForUser(user) : "/dashboard";
  const initials =
    user?.name
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ME";

  return (
    <header
      className={`lux-nav-shell ${scrolled ? "is-scrolled" : ""} ${hasLightHero ? "is-light" : ""}`}
    >
      <div className="lux-nav">
        <Link
          href="/"
          prefetch={false}
          onClick={(e) => {
            try {
              document.cookie = "from_logo=1; path=/; max-age=60";
            } catch {}
            if (
              typeof window !== "undefined" &&
              window.location.pathname === "/"
            ) {
              window.scrollTo({ top: 0, behavior: "smooth" });
              e.preventDefault();
              return;
            }
            e.preventDefault();
            window.location.href = "/";
          }}
          className="lux-brand select-none cursor-pointer"
          aria-label="GrihaBandhu home"
        >
          <Image
            src="/grihabandhu-blue-gold-logo.webp"
            alt="GrihaBandhu"
            width={105}
            height={30}
            priority
          />
        </Link>

        <nav className="lux-nav-links" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "is-active" : ""}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="lux-nav-actions">
          {user ? (
            <div ref={accountMenuRef} className="lux-account-menu">
              <button
                type="button"
                className="lux-nav-cta lux-account-trigger"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((isOpen) => !isOpen)}
              >
                <span className="lux-account-initials">{initials}</span>
                <span className="lux-account-name">{user.name}</span>
                <ChevronDown
                  size={14}
                  className={accountMenuOpen ? "is-open" : ""}
                />
              </button>
              {accountMenuOpen && (
                <div className="lux-account-dropdown" role="menu">
                  <p className="lux-account-email">{user.email}</p>
                  <Link
                    href={dashboardHref}
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                  >
                    <LayoutDashboard size={15} /> Go to dashboard
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => logout()}
                  >
                    <LogOut size={15} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="lux-nav-cta" onClick={handleLogin}>
              Login <LogIn size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="lux-menu-button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? "Close navigation" : "Open navigation"}
        >
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      <div
        id="mobile-navigation"
        hidden={!open}
        // The grid's extra account row otherwise remains an invisible hit target.
        style={open ? undefined : { display: "none" }}
        className={`lux-mobile-nav ${open ? "is-open" : ""}`}
      >
        <nav aria-label="Mobile navigation">
          {navLinks.map((item, index) => (
            <Link key={item.href} href={item.href}>
              <span>0{index + 1}</span>
              {item.label}
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </nav>
        {user ? (
          <div className="lux-mobile-account-actions">
            <Link href={dashboardHref} className="lux-mobile-login">
              <LayoutDashboard size={15} /> Go to dashboard
            </Link>
            <button
              type="button"
              className="lux-mobile-signout"
              onClick={() => logout()}
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="lux-mobile-login"
            onClick={handleLogin}
          >
            <LogIn size={15} /> Login to client portal
          </button>
        )}
      </div>
    </header>
  );
}

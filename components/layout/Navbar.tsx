"use client";

import Link from "next/link";
import { ArrowUpRight, LogIn, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { login } from "@/lib/login";
import { POST_LOGIN_REDIRECT_KEY } from "@/components/auth/PostLoginRedirect";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Projects", href: "/portfolio" },
  { label: "Locations", href: "/locations" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const hasLightHero = pathname !== "/" && pathname !== "/services";

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const handleLogin = () => {
    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, "/post-login");
    } catch {
      // Continue when storage is unavailable; the backend still owns sign-in.
    }
    login("/post-login");
  };

  return (
    <header className={`lux-nav-shell ${scrolled ? "is-scrolled" : ""} ${hasLightHero ? "is-light" : ""}`}>
      <div className="lux-nav">
        <Link href="/" className="lux-brand" aria-label="GrihaBandhu home">
          <img src="/grihabandhu-blue-gold-logo.png" alt="GrihaBandhu" style={{ filter: "brightness(0) invert(1)" }} />
        </Link>

        <nav className="lux-nav-links" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "is-active" : ""}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Public navigation keeps Login as its single primary action. */}
        <div className="lux-nav-actions">
          <button type="button" className="lux-nav-cta" onClick={handleLogin}>
            Login <LogIn size={14} />
          </button>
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

      <div id="mobile-navigation" className={`lux-mobile-nav ${open ? "is-open" : ""}`}>
        <nav aria-label="Mobile navigation">
          {navLinks.map((item, index) => (
            <Link key={item.href} href={item.href}>
              <span>0{index + 1}</span>
              {item.label}
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </nav>
        <button type="button" className="lux-mobile-login" onClick={handleLogin}>
          <LogIn size={15} /> Login to client portal
        </button>
      </div>
    </header>
  );
}

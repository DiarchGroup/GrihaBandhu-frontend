"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Instagram, Linkedin, Youtube } from "lucide-react";

const links = [
  ["About", "/about"],
  ["Projects", "/portfolio"],
  ["Services", "/services"],
  ["Locations", "/locations"],
  ["Contact", "/contact"],
];

const companyLinks = [
  ["Franchise", "/franchise"],
  ["Careers", "/contact"],
  ["Privacy enquiries", "/contact"],
  ["Service terms enquiries", "/contact"],
];

export function Footer() {
  return (
    <footer className="lux-footer lux-footer-premium">
      <div className="lux-footer-shell">
        <div className="lux-footer-divider" />

        <div className="lux-footer-grid">
          <div className="lux-footer-brand">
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
              aria-label="GrihaBandhu home"
              className="inline-block select-none hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Image
                src="/grihabandhu-blue-gold-logo.webp"
                alt="GrihaBandhu"
                width={140}
                height={40}
                style={{ filter: "brightness(0) invert(1)" }}
                className="h-8 w-auto object-contain"
              />
            </Link>
            <p>
              Architecture, construction, and transparent project
              delivery-considered as one seamless experience.
            </p>
          </div>
          <nav className="lux-footer-explore" aria-label="Explore">
            <h3>Explore</h3>
            {links.map(([label, href]) => (
              <Link key={label} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <nav className="lux-footer-company" aria-label="Company">
            <h3>Company</h3>
            {companyLinks.map(([label, href]) => (
              <Link key={label} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="lux-footer-contact">
            <h3>Contact</h3>
            <div>
              <span>Headquarters</span>
              <p>
                House No. 28, Vasant Vihar Colony
                <br />
                opp. Tapasya Complex, Boring Road
                <br />
                Patna, Bihar 800001
              </p>
            </div>
            <div style={{ marginTop: "24px" }}>
              <span>Email</span>
              <a href="mailto:info@grihabandhu.com">info@grihabandhu.com</a>
            </div>
            <div>
              <span>Phone</span>
              <a href="tel:+919031845736">+91 90318 45736</a>
            </div>
          </div>
          <div className="lux-footer-social">
            <h3>Follow</h3>
            <div className="lux-socials">
              <a href="#" aria-label="Instagram">
                <Instagram size={17} />
              </a>
              <a href="#" aria-label="LinkedIn">
                <Linkedin size={17} />
              </a>
              <a href="#" aria-label="YouTube">
                <Youtube size={17} />
              </a>
            </div>
          </div>
          <div className="lux-footer-portal-wrap">
            <span>Already building with us?</span>
            <Link href="/dashboard" className="lux-footer-portal">
              Client portal <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <div className="lux-footer-watermark" aria-hidden="true">
          GRIHA
          <br />
          BANDHU.
        </div>

        <div className="lux-footer-bottom">
          <div>
            <strong>© 2026 GrihaBandhu</strong>
            <span>A DiArch Group Platform</span>
          </div>
          <div>
            <strong>GrihaBandhu</strong>
            <span>Thoughtfully Built in India</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

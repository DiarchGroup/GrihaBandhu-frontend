import Link from "next/link";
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
  ["Privacy", "/"],
  ["Terms", "/"],
];

export function Footer() {
  return (
    <>
      <section className="lux-prefooter-cta">
        <div className="lux-prefooter-cta-inner">
          <p>Ready to begin?</p>
          <h2><span>Let&apos;s build your</span><br /><em>forever home.</em></h2>
          <div className="lux-prefooter-copy">
            <p>Bring us your site, your aspirations, or simply an idea. We&apos;ll help turn the next step into a clear, considered plan.</p>
          </div>
          <Link href="/contact">
            Start your inquiry <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <footer className="lux-footer lux-footer-premium">
        <div className="lux-footer-shell">
          <div className="lux-footer-divider" />

          <div className="lux-footer-grid">
          <div className="lux-footer-brand">
            <img src="/grihabandhu-blue-gold-logo.png" alt="GrihaBandhu" style={{ filter: "brightness(0) invert(1)" }} />
            <p>Architecture, construction, and transparent project delivery—considered as one seamless experience.</p>
          </div>
          <nav className="lux-footer-explore" aria-label="Explore">
            <h3>Explore</h3>
            {links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
          <nav className="lux-footer-company" aria-label="Company">
            <h3>Company</h3>
            {companyLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
          </nav>
          <div className="lux-footer-contact">
            <h3>Contact</h3>
            <div>
              <span>Studio</span>
              <p>Basant Vihar Colony<br />Anandpuri<br />Patna 800001</p>
            </div>
            <div>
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
              <a href="#" aria-label="Instagram"><Instagram size={17} /></a>
              <a href="#" aria-label="LinkedIn"><Linkedin size={17} /></a>
              <a href="#" aria-label="YouTube"><Youtube size={17} /></a>
            </div>
          </div>
          <div className="lux-footer-portal-wrap">
            <span>Already building with us?</span>
            <Link href="/dashboard" className="lux-footer-portal">Client portal <ArrowUpRight size={15} /></Link>
          </div>
          </div>

          <div className="lux-footer-watermark" aria-hidden="true">GRIHA<br />BANDHU.</div>

          <div className="lux-footer-bottom">
            <div><strong>© 2026 GrihaBandhu</strong><span>A DiArch Group Platform</span></div>
            <div><strong>RERA Registered</strong><span>Thoughtfully Built in India</span></div>
          </div>
        </div>
      </footer>
    </>
  );
}

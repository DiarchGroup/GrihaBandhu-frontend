import Link from "next/link";
import { Facebook, Instagram, Linkedin, ShieldCheck, Youtube } from "lucide-react";

const footerSections = [
  {
    title: "Platform",
    links: [
      ["AI home planner", "/ai-planner"],
      ["Customer dashboard", "/dashboard"],
      ["Design and drawings", "/designs"],
      ["Material selection", "/materials"],
      ["Payments and EMI", "/payments"],
      ["Live site cameras", "/live-monitor"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About Diarch Group", "/contact"],
      ["Franchise network", "/franchise"],
      ["Careers", "/contact"],
      ["Diarch News", "/contact"],
      ["Contact us", "/contact"],
      ["Press and media", "/contact"],
    ],
  },
];

const legalLinks = ["Privacy policy", "Terms of service", "Refund policy", "RERA compliance"];

const socialPlatforms = [
  [Facebook, "Facebook"],
  [Instagram, "Instagram"],
  [Youtube, "YouTube"],
  [Linkedin, "LinkedIn"],
];

export function Footer() {
  return (
    <footer className="site-footer relative overflow-hidden text-white">
      <div className="site-footer-accent" aria-hidden="true" />

      <div className="site-footer-main mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-10 lg:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-x-10 lg:grid-cols-[minmax(320px,1.45fr)_repeat(3,minmax(140px,0.7fr))] lg:gap-12">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 lg:pr-8">
            <div className="site-footer-brand-name">Grihabandhu.com</div>
            <p className="site-footer-tagline mt-2.5">
              &quot;From Empty Land to Happy Home — Everything in One Place.&quot;
            </p>
            <p className="site-footer-description mt-5 max-w-md">
              India&apos;s first end-to-end home construction platform by Diarch Group. Connecting homeowners with
              architects, engineers, contractors, and finance — through one trusted digital interface with 24×7
              live monitoring.
            </p>
            <div className="site-footer-rera mt-6 inline-flex items-center gap-2 rounded-full px-3.5 py-2">
              <ShieldCheck className="size-4" strokeWidth={1.8} />
              <span>RERA Registered · GRB-BIHAR-2026</span>
            </div>
          </div>

          {footerSections.map((section) => (
            <nav key={section.title} aria-label={`${section.title} footer links`}>
              <h4 className="site-footer-heading">{section.title}</h4>
              <ul className="site-footer-links mt-6 list-none space-y-3 p-0">
                {section.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="site-footer-link no-underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <nav aria-label="Legal footer links">
              <h4 className="site-footer-heading">Legal &amp; Follow</h4>
              <ul className="site-footer-links mt-6 list-none space-y-3 p-0">
                {legalLinks.map((label) => (
                  <li key={label}>
                    <Link href="/contact" className="site-footer-link no-underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="site-footer-follow mt-7 border-t pt-5">
              <h5 className="text-[10px] font-bold uppercase tracking-[0.18em]">Follow us</h5>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {socialPlatforms.map(([Icon, label]) => {
                  const IconComp = Icon as typeof Facebook;
                  return (
                    <button
                      key={label as string}
                      className="site-footer-social grid size-9 place-items-center rounded-full"
                      type="button"
                      title={label as string}
                      aria-label={label as string}
                    >
                      <IconComp className="size-[15px]" strokeWidth={1.8} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="site-footer-bottom-shell">
        <div className="site-footer-bottom mx-auto grid max-w-7xl gap-3 px-5 py-6 text-[11px] leading-relaxed sm:px-8 md:grid-cols-[1.1fr_0.9fr] md:items-center md:gap-8 lg:px-10">
          <div className="site-footer-copyright">
            © 2026 Grihabandhu.com · A Diarch Group Platform · Patna, Bihar, India · All rights reserved.
          </div>
          <div className="site-footer-credentials flex flex-wrap gap-x-2 gap-y-1 md:justify-end md:text-right">
            <span>CIN: U70109BR2026PTC123456</span>
            <span aria-hidden="true">·</span>
            <span>GST: 10AAACD1234F1Z5</span>
            <span aria-hidden="true">·</span>
            <span>RERA: GRB-BIHAR-2026</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

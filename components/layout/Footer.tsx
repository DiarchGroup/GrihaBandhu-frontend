import Link from "next/link";
import { Facebook, Instagram, Linkedin, ShieldCheck, Youtube } from "lucide-react";

const linkGroups = [
  {
    title: "Platform",
    links: [
      { label: "AI home planner", href: "/ai-planner" },
      { label: "Customer dashboard", href: "/dashboard" },
      { label: "Design and drawings", href: "/designs" },
      { label: "Material selection", href: "/materials" },
      { label: "Payments and EMI", href: "/payments" },
      { label: "Live site cameras", href: "/live-monitor" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Diarch Group", href: "/contact" },
      { label: "Franchise network", href: "/franchise" },
      { label: "Careers", href: "/contact" },
      { label: "Diarch News", href: "/contact" },
      { label: "Contact us", href: "/contact" },
      { label: "Press and media", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: "/contact" },
      { label: "Terms of service", href: "/contact" },
      { label: "Refund policy", href: "/contact" },
      { label: "RERA compliance", href: "/contact" },
    ],
  },
];

const socials = [
  { Icon: Facebook, label: "Facebook" },
  { Icon: Instagram, label: "Instagram" },
  { Icon: Youtube, label: "YouTube" },
  { Icon: Linkedin, label: "LinkedIn" },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#0B3B25] text-white border-t border-[#F3C516]/20">
      {/* Ambient glow accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-[#F3C516]/5 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 size-80 rounded-full bg-[#F3C516]/[0.03] blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-6 py-12 sm:py-16">
        <div className="grid gap-10 sm:gap-10 grid-cols-2 lg:grid-cols-12">
          {/* Brand block */}
          <div className="col-span-2 lg:col-span-4">
            <div className="text-xl font-bold tracking-tight text-white">
              Grihabandhu<span className="text-[#F3C516]">.com</span>
            </div>

            <div className="mt-3 border-l-2 border-[#F3C516]/60 pl-3">
              <p className="text-[13px] italic leading-relaxed text-[#F3C516]/90">
                &ldquo;From Empty Land to Happy Home&nbsp;&mdash; Everything in One Place.&rdquo;
              </p>
            </div>

            <p className="mt-5 max-w-xs text-xs leading-relaxed text-white/55">
              India&apos;s first end-to-end home construction platform by Diarch Group. Connecting homeowners with
              architects, engineers, contractors, and finance &mdash; through one trusted digital interface with 24&times;7
              live monitoring.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#F3C516]/30 bg-[#F3C516]/10 px-3.5 py-1.5 text-[11px] font-semibold text-[#F3C516] whitespace-nowrap">
              <ShieldCheck className="size-3.5 shrink-0" />
              <span>RERA Registered · GRB-BIHAR-2026</span>
            </div>
          </div>

          {/* Link columns */}
          {linkGroups.map((group) => (
            <div key={group.title} className="lg:col-span-2">
              <h4 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F3C516] mb-4">
                <span className="h-px w-4 bg-[#F3C516]/40" />
                {group.title}
              </h4>
              <ul className="space-y-2.5 list-none p-0 m-0">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center gap-1.5 text-xs text-white/55 no-underline transition-colors hover:text-[#F3C516]"
                    >
                      <span className="h-1 w-0 rounded-full bg-[#F3C516] transition-all duration-300 group-hover:w-2.5" />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Social block */}
          <div className="col-span-2 lg:col-span-2">
            <h5 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F3C516] mb-4">Follow us</h5>
            <div className="flex gap-2.5">
              {socials.map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  title={label}
                  className="grid size-9 place-items-center rounded-xl bg-white/5 border border-white/10 text-white/60 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F3C516] hover:text-[#0B3B25] hover:border-[#F3C516]"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col md:flex-row flex-wrap gap-x-6 gap-y-2 md:items-center md:justify-between text-[11px] text-white/40">
          <div>© 2026 Grihabandhu.com · A Diarch Group Platform · Patna, Bihar, India · All rights reserved.</div>
          <div className="tracking-wide">CIN: U70109BR2026PTC123456 · GST: 10AAACD1234F1Z5 · RERA: GRB-BIHAR-2026</div>
        </div>
      </div>
    </footer>
  );
}

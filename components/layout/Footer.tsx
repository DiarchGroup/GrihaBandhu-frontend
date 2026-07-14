import Link from "next/link";
import { Facebook, Instagram, Linkedin, ShieldCheck, Youtube } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#0B3B25] text-white py-10 sm:py-12 border-t border-[#F3C516]/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 sm:gap-10 grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-lg font-bold text-white mb-2">Grihabandhu.com</div>
            <div className="text-xs italic text-[#F3C516] mb-4">
              "From Empty Land to Happy Home — Everything in One Place."
            </div>
            <p className="text-xs leading-5 text-white/60 mb-4">
              India's first end-to-end home construction platform by Diarch Group. Connecting homeowners with
              architects, engineers, contractors, and finance — through one trusted digital interface with 24×7
              live monitoring.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F3C516]/30 bg-[#F3C516]/10 px-3.5 py-1 text-[11px] font-medium text-[#F3C516]">
              <ShieldCheck className="size-3.5" />
              RERA Registered · GRB-BIHAR-2026
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F3C516] mb-4">Platform</h4>
            <ul className="space-y-2 text-xs text-white/60 list-none p-0">
              <li>
                <Link href="/ai-planner" className="hover:text-[#F3C516] no-underline">
                  AI home planner
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#F3C516] no-underline">
                  Customer dashboard
                </Link>
              </li>
              <li>
                <Link href="/designs" className="hover:text-[#F3C516] no-underline">
                  Design and drawings
                </Link>
              </li>
              <li>
                <Link href="/materials" className="hover:text-[#F3C516] no-underline">
                  Material selection
                </Link>
              </li>
              <li>
                <Link href="/payments" className="hover:text-[#F3C516] no-underline">
                  Payments and EMI
                </Link>
              </li>
              <li>
                <Link href="/live-monitor" className="hover:text-[#F3C516] no-underline">
                  Live site cameras
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F3C516] mb-4">Company</h4>
            <ul className="space-y-2 text-xs text-white/60 list-none p-0">
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  About Diarch Group
                </Link>
              </li>
              <li>
                <Link href="/franchise" className="hover:text-[#F3C516] no-underline">
                  Franchise network
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Careers
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Diarch News
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Contact us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Press and media
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F3C516] mb-4">Legal & Follow</h4>
            <ul className="space-y-2 text-xs text-white/60 mb-5 list-none p-0">
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Terms of service
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  Refund policy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F3C516] no-underline">
                  RERA compliance
                </Link>
              </li>
            </ul>
            <h5 className="text-[11px] font-semibold text-[#F3C516] mb-2 uppercase tracking-wide">Follow us</h5>
            <div className="flex gap-2">
              {[
                [Facebook, "Facebook"],
                [Instagram, "Instagram"],
                [Youtube, "YouTube"],
                [Linkedin, "LinkedIn"],
              ].map(([Icon, label], index) => {
                const IconComp = Icon as typeof Facebook;
                return (
                  <button
                    key={index}
                    className="grid size-8 place-items-center rounded-lg bg-white/5 border border-white/10 text-white/60 hover:bg-[#F3C516] hover:text-[#0B3B25] transition-colors"
                    type="button"
                    title={label as string}
                  >
                    <IconComp className="size-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/5 flex flex-col md:flex-row flex-wrap gap-x-6 gap-y-2 md:justify-between text-xs text-[#5a7a9a]">
          <div>© 2026 Grihabandhu.com · A Diarch Group Platform · Patna, Bihar, India · All rights reserved.</div>
          <div>CIN: U70109BR2026PTC123456 · GST: 10AAACD1234F1Z5 · RERA: GRB-BIHAR-2026</div>
        </div>
      </div>
    </footer>
  );
}

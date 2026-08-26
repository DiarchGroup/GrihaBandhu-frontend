import Link from "next/link";
// Fresh build update for luxury portfolio slider
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Camera,
  Check,
  Cpu,
  DraftingCompass,
  IndianRupee,
  Layers3,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import PostLoginRedirect from "@/components/auth/PostLoginRedirect";
import ReviewsSlider from "@/components/marketing/ReviewsSlider";
import PortfolioSlider from "@/components/marketing/PortfolioSlider";
import AmbientGlow from "@/components/marketing/AmbientGlow";



const capabilities = [
  { icon: DraftingCompass, label: "Design intelligence", value: "100%", detail: "Vastu-aware" },
  { icon: Camera, label: "Live visibility", value: "24/7", detail: "Site access" },
  { icon: IndianRupee, label: "Cost transparency", value: "0", detail: "Hidden charges" },
  { icon: Bot, label: "AI planning", value: "10×", detail: "Faster decisions" },
];

export default function MarketingPage() {
  return (
    <main className="royal-site">
      <AmbientGlow />
      <PostLoginRedirect />

      <section className="royal-hero">
        <img
          className="royal-hero-image"
          src="/images/hero-villa-construction.webp"
          alt="Homeowners and an architect reviewing plans beside a modern GrihaBandhu villa under construction"
        />
        <div className="royal-hero-shade" />

        <div className="royal-hero-signals" aria-hidden="true">
          <span className="signal-one">Live site visibility</span>
          <span className="signal-two">Milestone-secured</span>
          <span className="signal-three">Designed around you</span>
          <span className="signal-four">Built for generations</span>
        </div>

        <div className="royal-hero-message">
          <h1>Build with confidence.<br />Live with ease.</h1>
          <p>Architecture, construction, payments, and live progress—coordinated through one accountable team.</p>
        </div>

        <div className="royal-hero-actions">
          <Link href="/contact" className="royal-hero-primary">
            Start your project <ArrowUpRight size={15} />
          </Link>
          <Link href="/portfolio" className="royal-hero-secondary">
            View projects <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="royal-manifesto">
        <div className="royal-section-title">
          <h2>REDEFINING<br />INDIAN HOMEBUILDING</h2>
          <p>From visionary architecture to accountable execution—one seamless system for modern living.</p>
        </div>

        <div className="royal-manifesto-grid royal-manifesto-grid-copy-only">
          <div className="royal-manifesto-copy">
            <p>We believe the future of homebuilding is defined by more than architecture alone. It is the seamless connection between design, technology, financial clarity, and the people who inhabit these spaces.</p>
            <Link href="/about">Our philosophy <ArrowUpRight size={15} /></Link>
          </div>
        </div>

        <div className="royal-bento">
          <article className="royal-stat royal-stat-purple">
            <span>01</span>
            <strong>120+</strong>
            <p>Homes delivered</p>
          </article>
          <div className="royal-bento-image">
            <img src="/images/modern_homebuilding_future.webp" alt="Architect and family reviewing digital blueprints in a modern luxury home" />
          </div>
          <article className="royal-stat">
            <span>02</span>
            <strong>7</strong>
            <p>Cities served</p>
          </article>
          <article className="royal-stat royal-stat-gold">
            <span>03</span>
            <strong>4.9/5</strong>
            <p>Homeowner rating</p>
          </article>
          <article className="royal-stat">
            <span>04</span>
            <strong>24/7</strong>
            <p>Live site monitoring</p>
          </article>
        </div>
      </section>

      <PortfolioSlider />

      <section className="royal-technology">
        <div className="royal-section-title">
          <h2>BUILT WITH<br />NEXT-GEN TECHNOLOGY</h2>
          <p>Your home is physical. The confidence behind it is powered by a connected digital platform.</p>
        </div>

        <div className="royal-tech-layout">
          <div className="royal-tech-visual">
            <img src="/images/walkthrough_preview.webp" alt="Digital architectural walkthrough preview" />
            <div className="royal-tech-orbit">
              <Cpu size={24} />
              <span>One connected<br />building system</span>
            </div>
            <div className="royal-tech-badge"><ShieldCheck size={16} /> Secure by design</div>
          </div>

          <div className="royal-tech-panel">
            <div className="royal-tech-panel-copy">
              <span>Digital foundation · 01</span>
              <h3>Clarity at every stage of the build.</h3>
              <p>Design decisions, site progress, payments, and approvals stay connected in one calm, transparent experience.</p>
            </div>

            <div className="royal-capabilities">
              {capabilities.map(({ icon: Icon, label, value, detail }, index) => (
                <article key={label}>
                  <div>
                    <Icon size={18} />
                    <span>0{index + 1}</span>
                  </div>
                  <strong>{value}</strong>
                  <span>{label}</span>
                  <p>{detail}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ReviewsSlider />
    </main>
  );
}

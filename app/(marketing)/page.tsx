import Link from "next/link";
import Image from "next/image";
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
import HeroActions from "@/components/marketing/HeroActions";
import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { resolveHomeRoute } from "@/lib/server/pm-access";
import { resolveProjectId } from "@/lib/server/current-project";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GrihaBandhu — Live Construction & Homebuilding in India",
  description: "Build your dream home with India's premier live construction ecosystem. Transparent pricing, 24/7 site cameras, and dedicated architects from plot to handover.",
  alternates: {
    canonical: "https://www.grihabandhu.com",
  },
  openGraph: {
    title: "Grihabandhu — India's First Live Construction Ecosystem",
    description: "India's first live construction ecosystem. Design, manage and monitor your home build on one platform with 24×7 live site cameras.",
    url: "https://www.grihabandhu.com",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.grihabandhu.com/#organization",
      "name": "GrihaBandhu",
      "url": "https://www.grihabandhu.com",
      "logo": "https://www.grihabandhu.com/grihabandhu-blue-gold-logo.webp",
      "description": "India's first live construction ecosystem with 24×7 camera transparency, turnkey execution, and architectural design.",
      "parentOrganization": {
        "@type": "Organization",
        "name": "Diarch Group"
      },
      "contactPoint": {
        "@type": "ContactPoint",
        "telephone": "+91-9031845736",
        "contactType": "customer service",
        "areaServed": "IN",
        "availableLanguage": ["English", "Hindi"]
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://www.grihabandhu.com/#website",
      "url": "https://www.grihabandhu.com",
      "name": "GrihaBandhu",
      "publisher": { "@id": "https://www.grihabandhu.com/#organization" }
    },
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "https://www.grihabandhu.com/#localbusiness",
      "name": "GrihaBandhu Construction Ecosystem",
      "url": "https://www.grihabandhu.com",
      "image": "https://www.grihabandhu.com/images/hero-villa-construction.webp",
      "telephone": "+919031845736",
      "priceRange": "₹₹₹₹",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "House No. 28, Vasant Vihar Colony, opp. Tapasya Complex, Boring Road",
        "addressLocality": "Patna",
        "addressRegion": "Bihar",
        "postalCode": "800001",
        "addressCountry": "IN"
      }
    }
  ]
};

const capabilities = [
  { icon: DraftingCompass, label: "Design intelligence", value: "100%", detail: "Vastu-aware" },
  { icon: Camera, label: "Live visibility", value: "24/7", detail: "Site access" },
  { icon: IndianRupee, label: "Cost transparency", value: "0", detail: "Hidden charges" },
  { icon: Bot, label: "AI planning", value: "10×", detail: "Faster decisions" },
];

export default async function MarketingPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const cookieStore = await cookies();
  const headerStore = await headers();

  const isLoggedOut =
    sp?.from === "logout" ||
    sp?.ref === "logout" ||
    cookieStore.get("from_logout")?.value === "1";

  const isFromLogo =
    isLoggedOut ||
    sp?.from === "logo" ||
    sp?.ref === "logo" ||
    headerStore.get("x-from-logo") === "1" ||
    cookieStore.get("from_logo")?.value === "1" ||
    /(orgadmin|finance|pm-|sitesv-|design-|engg-|platformadmin|dashboard|welcome|client-portal)/i.test(headerStore.get("referer") || "");

  // Auto-redirect guard: routes logged-in users to their dashboard/welcome,
  // with an exception when navigating via clicking the logo or logging out.
  const user = isLoggedOut ? null : await getAuthenticatedUser();

  if (!isFromLogo && user) {
    const home = await resolveHomeRoute(user);
    if (user.skipLandingPage === true) {
      return redirect(home);
    }
    return redirect("/welcome");
  }

  let heroInitialState = {
    isLoggedIn: false,
    hasProject: false,
    dashboardHref: "/dashboard",
  };

  if (user && !isLoggedOut) {
    const dashboardHref = await resolveHomeRoute(user);
    let hasProject = Boolean(user.project_id && user.project_id.trim() !== "");
    if (!hasProject) {
      const assignedProjectId = await resolveProjectId();
      hasProject = Boolean(assignedProjectId && assignedProjectId.trim() !== "");
    }
    heroInitialState = {
      isLoggedIn: true,
      hasProject,
      dashboardHref,
    };
  }

  return (
    <main className="royal-site">
      <JsonLd data={homeSchema} />
      <AmbientGlow />
      <PostLoginRedirect />

      <section className="royal-hero">
        <Image
          className="royal-hero-image"
          src="/images/hero-villa-construction.webp"
          alt="Homeowners and an architect reviewing plans beside a modern GrihaBandhu villa under construction"
          fill
          priority
          sizes="100vw"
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

        <HeroActions initialState={heroInitialState} />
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
          <div className="royal-bento-image relative overflow-hidden">
            <Image
              src="/images/modern_homebuilding_future.webp"
              alt="Architect and family reviewing digital blueprints in a modern luxury home"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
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
          <div className="royal-tech-visual relative overflow-hidden">
            <Image
              src="/images/walkthrough_preview.webp"
              alt="Digital architectural walkthrough preview"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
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

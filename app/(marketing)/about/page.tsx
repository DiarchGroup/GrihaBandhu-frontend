import type { Metadata } from "next";
import { Compass, Eye, Handshake, Heart, ShieldCheck, Users } from "lucide-react";
import EditorialPage from "@/components/marketing/EditorialPage";
import JsonLd from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "About GrihaBandhu — Trusted Modern Home Construction India",
  description: "Discover GrihaBandhu's mission to eliminate construction anxiety. Learn about our multidisciplinary team of architects, engineers, and digital innovators.",
  alternates: {
    canonical: "https://www.grihabandhu.com/about",
  },
  openGraph: {
    title: "About GrihaBandhu — Trusted Modern Home Construction India",
    description: "Discover GrihaBandhu's mission to eliminate construction anxiety. Learn about our multidisciplinary team of architects, engineers, and digital innovators.",
    url: "https://www.grihabandhu.com/about",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

const aboutSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": "https://www.grihabandhu.com/about#webpage",
  "url": "https://www.grihabandhu.com/about",
  "name": "About GrihaBandhu — Trusted Modern Home Construction India",
  "description": "GrihaBandhu's mission to eliminate construction anxiety through architectural excellence, structural rigor, and live transparency.",
  "mainEntity": {
    "@type": "Organization",
    "name": "GrihaBandhu",
    "url": "https://www.grihabandhu.com",
    "parentOrganization": {
      "@type": "Organization",
      "name": "Diarch Group"
    }
  }
};

export default function AboutPage() {
  return (
    <>
      <JsonLd data={aboutSchema} />
      <EditorialPage
        pageClassName="lux-about-page"
        eyebrow="About GrihaBandhu"
        title="A better way"
        accent="to build home."
        intro="GrihaBandhu was created to replace construction anxiety with clarity—bringing excellent design, disciplined execution, and homeowner confidence together."
        image="/images/luxury_villa_daylight.webp"
        imageAlt="A modern luxury villa exterior with daylight landscaping"
        imageClassName="lux-page-hero-image--card"
        statement="A home should carry your story—not the stress of how it was made."
        statementCopy="We are a multidisciplinary team of architects, engineers, project managers, and technology specialists. Our shared purpose is simple: make building a home feel as thoughtful as living in one."
        features={[
          { icon: Compass, title: "Design with purpose", copy: "Every plan begins with climate, context, Vastu, and the daily rhythms of your family." },
          { icon: Eye, title: "Radical visibility", copy: "Live cameras, clear milestones, and documented decisions keep you close to the work from anywhere." },
          { icon: ShieldCheck, title: "Built-in accountability", copy: "One team owns quality, cost, schedule, and communication from start to finish." },
          { icon: Heart, title: "Human at every step", copy: "Technology supports the relationship. A dedicated expert remains your single point of contact." },
          { icon: Users, title: "Specialists, together", copy: "Architects, engineers, designers, and builders collaborate within one coordinated system." },
          { icon: Handshake, title: "Care That Continues After Handover", copy: "Our relationship continues with documentation, support, and dependable post-delivery care." },
        ]}
      />
    </>
  );
}

import type { Metadata } from "next";
import { Bot, Boxes, Camera, DraftingCompass, HardHat, IndianRupee } from "lucide-react";
import EditorialPage from "@/components/marketing/EditorialPage";
import JsonLd from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Turnkey Home Construction & Architectural Services India",
  description: "Explore full-service turnkey construction, AI-assisted architectural design, Vastu compliance, interior styling, and live project monitoring across India.",
  alternates: {
    canonical: "https://www.grihabandhu.com/services",
  },
  openGraph: {
    title: "Turnkey Home Construction & Architectural Services India",
    description: "Explore full-service turnkey construction, AI-assisted architectural design, Vastu compliance, interior styling, and live project monitoring across India.",
    url: "https://www.grihabandhu.com/services",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

const servicesSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": "https://www.grihabandhu.com/services#service",
  "name": "Turnkey Residential Construction & Architectural Design",
  "provider": {
    "@type": "Organization",
    "name": "GrihaBandhu",
    "url": "https://www.grihabandhu.com"
  },
  "serviceType": "Turnkey Home Construction",
  "areaServed": "IN",
  "description": "Full-service architectural design, structural engineering, civil construction, interior styling, and 24/7 live site camera monitoring."
};

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={servicesSchema} />
      <EditorialPage
        pageClassName="lux-services-page"
        eyebrow="Full-service construction"
        title="From possibility"
        accent="to place."
        intro="Architecture, engineering, interiors, procurement, and construction-planned as one connected journey and delivered by one accountable team."
        image="/images/luxury_villa_landscape.webp"
        imageAlt="Contemporary luxury villa integrated into a lush landscape"
        heroBackground="/images/construction_site.webp"
        heroHighlights={[
          "Architecture + Vastu",
          "Turnkey construction",
          "Materials + interiors",
          "Live site visibility",
        ]}
        statement="One brief. One coordinated team. One beautifully resolved home."
        statementCopy="Instead of managing a maze of consultants and contractors, you work with a dedicated GrihaBandhu team. We align design ambition, technical reality, budget, and schedule before work begins."
        features={[
          { icon: DraftingCompass, title: "Architecture & Vastu", copy: "Site-responsive planning, elevations, structural coordination, permissions, and Vastu alignment." },
          { icon: Bot, title: "AI design studio", copy: "Explore layouts and visual directions quickly, then refine them with an experienced architect." },
          { icon: HardHat, title: "Turnkey construction", copy: "End-to-end site execution with daily supervision, safety protocols, and quality control." },
          { icon: Boxes, title: "Materials & interiors", copy: "Curated finishes, reliable procurement, custom joinery, and complete interior styling." },
          { icon: Camera, title: "Live monitoring", copy: "Secure camera access, photo updates, milestone evidence, and project communication in one place." },
          { icon: IndianRupee, title: "Cost & payment planning", copy: "Detailed BOQs, transparent selections, and protected milestone-linked payments." },
        ]}
      />
    </>
  );
}

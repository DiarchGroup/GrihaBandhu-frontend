import type { Metadata } from "next";
import Image from "next/image";
import JsonLd from "@/components/seo/JsonLd";
import { MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "Luxury Home Projects & Architecture Portfolio | GrihaBandhu",
  description: "Browse our showcase of bespoke modern residences, luxury villas, and courtyard homes crafted with uncompromising quality and architectural excellence.",
  alternates: {
    canonical: "https://www.grihabandhu.com/portfolio",
  },
  openGraph: {
    title: "Luxury Home Projects & Architecture Portfolio | GrihaBandhu",
    description: "Browse our showcase of bespoke modern residences, luxury villas, and courtyard homes crafted with uncompromising quality and architectural excellence.",
    url: "https://www.grihabandhu.com/portfolio",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

const portfolio = [
  { name: "Aangan Niwas", city: "Patna", tag: "Architecture · Build", image: "/images/construction_house_1.jpg", size: "wide", address: "House No. 28, Vasant Vihar Colony opp. Tapasya Complex, Boring Road Patna, Bihar 800001" },
  { name: "Vanya Villa", city: "Ranchi", tag: "Turnkey residence", image: "/images/construction_house_2.jpg", size: "tall", address: "Floor no. 4, Unit No. 4010 & 4011, Skyline Building, Kadru, Ranchi, Jharkhand - 834 002." },
  { name: "Surya Kiran", city: "Delhi", tag: "Architecture · Interiors", image: "/images/construction_house_3.jpg", size: "standard", address: "Corporate Office: 3rd Floor, Community Center Commercial Complex Industrial Area, Okhla Phase 1 New Delhi - 110020." },
  { name: "Ganga Heights", city: "Greater Patna", tag: "High-Rise Residential", image: "/images/construction_house_4.jpg", size: "wide", address: "Sector 4, Greater Patna Township, Patna, Bihar" },
  { name: "Kailash Residence", city: "South Delhi", tag: "Luxury Villa", image: "/images/construction_house_5.jpg", size: "tall", address: "Block B, Greater Kailash 2, New Delhi" },
];

const portfolioSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": "https://www.grihabandhu.com/portfolio#collection",
  "name": "Luxury Home Projects & Architecture Portfolio",
  "description": "Showcase of bespoke residential construction and luxury architecture across India by GrihaBandhu.",
};

export default function PortfolioPage() {
  return (
    <main className="lux-site lux-inner-page lux-portfolio-page">
      <JsonLd data={portfolioSchema} />
      <section className="lux-portfolio-head">
        <p className="lux-kicker">Selected projects</p>
        <div>
          <h1>Homes shaped by<br /><em>people and place.</em></h1>
          <p>Every GrihaBandhu home begins with a different family, site, and ambition. The result should never feel copied.</p>
        </div>
      </section>
      <section className="lux-portfolio-grid">
        {portfolio.map((item, index) => (
          <article className={`lux-portfolio-card lux-portfolio-${item.size} group`} key={item.name}>
            <div className="lux-portfolio-image relative overflow-hidden">
              <Image
                src={item.image}
                alt={`${item.name}, ${item.city}`}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="lux-portfolio-meta">
              <span>0{index + 1} · {item.city}</span>
              <div><h2>{item.name}</h2><p>{item.tag}</p></div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

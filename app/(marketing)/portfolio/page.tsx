import type { Metadata } from "next";
import Image from "next/image";
import JsonLd from "@/components/seo/JsonLd";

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
  { name: "The Courtyard House", city: "Patna", tag: "Architecture · Build", image: "/images/luxury_courtyard_twilight.webp", size: "wide" },
  { name: "Verdant Villa", city: "Ranchi", tag: "Turnkey residence", image: "/images/luxury_villa_landscape.webp", size: "tall" },
  { name: "House of Light", city: "Lucknow", tag: "Architecture · Interiors", image: "/images/luxury_facade_golden_hour.webp", size: "standard" },
  { name: "Stillwater House", city: "Bhopal", tag: "Turnkey residence", image: "/images/luxury_pool_sunset.webp", size: "standard" },
  { name: "The Dusk Residence", city: "Varanasi", tag: "Architecture · Build", image: "/images/luxury_facade_dusk.webp", size: "wide" },
  { name: "Skyline Penthouse", city: "Patna", tag: "Interiors", image: "/images/luxury_penthouse_sunset.webp", size: "standard" },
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
          <article className={`lux-portfolio-card lux-portfolio-${item.size}`} key={item.name}>
            <div className="lux-portfolio-image relative">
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

import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Cities We Build In — Patna, Ranchi, Lucknow | GrihaBandhu",
  description: "Find GrihaBandhu studios and active homebuilding sites across Patna, Ranchi, Lucknow, Bhopal, Varanasi, and Bhubaneswar. Check your location today.",
  alternates: {
    canonical: "https://www.grihabandhu.com/locations",
  },
  openGraph: {
    title: "Cities We Build In — Patna, Ranchi, Lucknow | GrihaBandhu",
    description: "Find GrihaBandhu studios and active homebuilding sites across Patna, Ranchi, Lucknow, Bhopal, Varanasi, and Bhubaneswar. Check your location today.",
    url: "https://www.grihabandhu.com/locations",
    siteName: "Grihabandhu.com",
    type: "website",
  },
};

const cities = [
  { name: "Patna", region: "Bihar", status: "Studio + active sites", image: "/images/patna_office.jpg", address: "House No. 28, Vasant Vihar Colony (opp. Tapasya Complex, Boring Road) Patna, Bihar - 800001" },
  { name: "Ranchi", region: "Jharkhand", status: "Active projects", image: "/images/ranchi_office.jpg", address: "Floor no. 4, Unit No. 4010 & 4011, Skyline Building, Kadru, Ranchi, Jharkhand - 834 002." },
  { name: "Delhi", region: "Delhi", status: "Now onboarding", image: "/images/delhi_office.jpg", address: "Corporate Office: 3rd Floor, Community Center Commercial Complex Industrial Area, Okhla Phase 1 New Delhi - 110020." },
];

const locationsSchema = {
  "@context": "https://schema.org",
  "@type": "ItemPage",
  "@id": "https://www.grihabandhu.com/locations#webpage",
  "name": "GrihaBandhu Operational Cities & Construction Locations",
  "description": "Directory of operational cities where GrihaBandhu provides live-camera turnkey construction and architectural services.",
};

export default function LocationsPage() {
  return (
    <main className="lux-site lux-inner-page">
      <JsonLd data={locationsSchema} />
      <section className="lux-location-hero">
        <div>
          <p className="lux-kicker">Where we build</p>
          <h1>Local expertise.<br /><em>One standard.</em></h1>
        </div>
        <p>Our city teams combine local contractor and material knowledge with GrihaBandhu&apos;s shared design, quality, and transparency systems.</p>
      </section>
      <section className="lux-city-grid">
        {cities.map((city, index) => (
          <article key={city.name} className="!rounded-none group relative overflow-hidden" style={{ borderRadius: '0px' }}>
            <Image
              src={city.image}
              alt={`GrihaBandhu project serving ${city.name}`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover !rounded-none"
              style={{ borderRadius: '0px' }}
            />
            <div className="lux-city-index !text-white/90 !border-white/30">0{index + 1}</div>
            <div>
              <span className="!text-white/80">{city.region}</span>
              <h2 className="!text-white">{city.name}</h2>
              <p className="!text-white/90 mb-1">{city.status}</p>
              <p className="!text-white/60 text-[9px] uppercase tracking-wider max-w-[220px] leading-tight flex items-start gap-1"><MapPin size={10} className="shrink-0 mt-[1px]" />{city.address}</p>
            </div>
            <Link href={`/contact?location=${city.name.toLowerCase()}`} aria-label={`Enquire in ${city.name}`}><ArrowUpRight size={17} /></Link>
          </article>
        ))}
      </section>
      <section className="lux-location-note">
        <p className="lux-kicker">Outside these cities?</p>
        <h2>Tell us where home is.</h2>
        <p>We evaluate select projects beyond our current studio network and are actively planning our next locations.</p>
        <Link href="/contact" className="lux-button lux-button-dark">Check your location <ArrowUpRight size={16} /></Link>
      </section>
    </main>
  );
}

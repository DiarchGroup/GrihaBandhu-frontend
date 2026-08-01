import { ArrowUpRight, Building2, MapPin, Radio, Route } from "lucide-react";
import Link from "next/link";

const cities = [
  { name: "Patna", region: "Bihar", status: "Studio + active sites", image: "/images/luxury_villa_daylight.webp" },
  { name: "Ranchi", region: "Jharkhand", status: "Active projects", image: "/images/luxury_villa_landscape.webp" },
  { name: "Lucknow", region: "Uttar Pradesh", status: "Now onboarding", image: "/images/luxury_facade_golden_hour.webp" },
  { name: "Bhopal", region: "Madhya Pradesh", status: "Now onboarding", image: "/images/luxury_pool_sunset.webp" },
  { name: "Varanasi", region: "Uttar Pradesh", status: "Consultations open", image: "/images/luxury_facade_dusk.webp" },
  { name: "Bhubaneswar", region: "Odisha", status: "Consultations open", image: "/images/luxury_courtyard_twilight.webp" },
];

export default function LocationsPage() {
  return (
    <main className="lux-site lux-inner-page">
      <section className="lux-location-hero">
        <div>
          <p className="lux-kicker">Where we build</p>
          <h1>Local expertise.<br /><em>One standard.</em></h1>
        </div>
        <p>Our city teams combine local contractor and material knowledge with GrihaBandhu&apos;s shared design, quality, and transparency systems.</p>
      </section>
      <section className="lux-location-band">
        <span><MapPin size={18} /> 7 cities</span>
        <span><Radio size={18} /> 36 active sites</span>
        <span><Building2 size={18} /> 120+ homes delivered</span>
        <span><Route size={18} /> Expanding thoughtfully</span>
      </section>
      <section className="lux-city-grid">
        {cities.map((city, index) => (
          <article key={city.name}>
            <img src={city.image} alt={`GrihaBandhu project serving ${city.name}`} />
            <div className="lux-city-index">0{index + 1}</div>
            <div>
              <span>{city.region}</span>
              <h2>{city.name}</h2>
              <p>{city.status}</p>
            </div>
            <Link href="/contact" aria-label={`Enquire in ${city.name}`}><ArrowUpRight size={17} /></Link>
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

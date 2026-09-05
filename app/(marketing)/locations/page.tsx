import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";

const cities = [
  { name: "Patna", region: "Bihar", status: "Studio + active sites", image: "/images/patna_office.jpg", address: "House No. 28, Vasant Vihar Colony (opp. Tapasya Complex, Boring Road) Patna, Bihar - 800001" },
  { name: "Ranchi", region: "Jharkhand", status: "Active projects", image: "/images/ranchi_office.jpg", address: "Ranchi, Jharkhand" },
  { name: "Delhi", region: "Delhi", status: "Now onboarding", image: "/images/delhi_office.jpg", address: "New Delhi, Delhi" },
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
      <section className="lux-city-grid">
        {cities.map((city, index) => (
          <article key={city.name} className="!rounded-none group relative overflow-hidden" style={{ borderRadius: '0px' }}>
            <img src={city.image} alt={`GrihaBandhu project serving ${city.name}`} className="!rounded-none" style={{ borderRadius: '0px' }} />
            <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/90 via-black/50 to-transparent pt-5 pb-12 px-4 -translate-y-full group-hover:translate-y-0 transition-transform duration-500 flex items-start gap-2 z-10">
              <MapPin size={15} className="text-[#C9A45C] shrink-0 mt-[2px]" />
              <span className="text-[12px] text-[#F5F1E8] leading-snug text-left drop-shadow-md">{city.address}</span>
            </div>
            <div className="lux-city-index !text-white/90 !border-white/30">0{index + 1}</div>
            <div>
              <span className="!text-white/80">{city.region}</span>
              <h2 className="!text-white">{city.name}</h2>
              <p className="!text-white/90">{city.status}</p>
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

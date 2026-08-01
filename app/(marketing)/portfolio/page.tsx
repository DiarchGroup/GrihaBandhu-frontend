const portfolio = [
  { name: "The Courtyard House", city: "Patna", tag: "Architecture · Build", image: "/images/luxury_courtyard_twilight.webp", size: "wide" },
  { name: "Verdant Villa", city: "Ranchi", tag: "Turnkey residence", image: "/images/luxury_villa_landscape.webp", size: "tall" },
  { name: "House of Light", city: "Lucknow", tag: "Architecture · Interiors", image: "/images/luxury_facade_golden_hour.webp", size: "standard" },
  { name: "Stillwater House", city: "Bhopal", tag: "Turnkey residence", image: "/images/luxury_pool_sunset.webp", size: "standard" },
  { name: "The Dusk Residence", city: "Varanasi", tag: "Architecture · Build", image: "/images/luxury_facade_dusk.webp", size: "wide" },
  { name: "Skyline Penthouse", city: "Patna", tag: "Interiors", image: "/images/luxury_penthouse_sunset.webp", size: "standard" },
];

export default function PortfolioPage() {
  return (
    <main className="lux-site lux-inner-page lux-portfolio-page">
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
            <div className="lux-portfolio-image">
              <img src={item.image} alt={`${item.name}, ${item.city}`} />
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

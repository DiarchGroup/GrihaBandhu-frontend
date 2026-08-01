"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from "lucide-react";

export interface Project {
  city: string;
  name: string;
  image: string;
  year: string;
  tag: string;
  area: string;
}

const projects: Project[] = [
  {
    city: "Patna",
    name: "The Courtyard House",
    image: "/images/luxury_courtyard_twilight.webp",
    year: "2026",
    tag: "Architecture · Build",
    area: "6,400 sq.ft",
  },
  {
    city: "Ranchi",
    name: "Verdant Villa",
    image: "/images/luxury_villa_landscape.webp",
    year: "2026",
    tag: "Turnkey Residence",
    area: "8,200 sq.ft",
  },
  {
    city: "Lucknow",
    name: "House of Light",
    image: "/images/luxury_facade_golden_hour.webp",
    year: "2027",
    tag: "Architecture · Interiors",
    area: "5,800 sq.ft",
  },
  {
    city: "Bhopal",
    name: "Stillwater House",
    image: "/images/luxury_pool_sunset.webp",
    year: "2027",
    tag: "Waterfront Residence",
    area: "9,100 sq.ft",
  },
  {
    city: "Patna",
    name: "Skyline Penthouse",
    image: "/images/luxury_penthouse_sunset.webp",
    year: "2026",
    tag: "Interior Architecture",
    area: "4,500 sq.ft",
  },
];

export default function PortfolioSlider() {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const slider = sliderRef.current;
    if (slider) {
      slider.addEventListener("scroll", checkScroll, { passive: true });
      window.addEventListener("resize", checkScroll);
    }
    return () => {
      if (slider) slider.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, []);

  const handleScroll = (direction: "left" | "right") => {
    if (!sliderRef.current) return;
    const cardWidth = 360 + 24;
    const scrollAmount = direction === "left" ? -cardWidth : cardWidth;
    sliderRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  return (
    <section className="royal-projects">
      <div className="royal-section-title">
        <h2>
          DISTINCT RESIDENCES<br />
          ACROSS INDIA
        </h2>
        <p>Distinct residences shaped by their owners, their land, and a bold vision for living.</p>
      </div>

      <div className="royal-portfolio-slider-container">
        <button
          type="button"
          onClick={() => handleScroll("left")}
          disabled={!canScrollLeft}
          className={`royal-slider-nav royal-slider-prev ${!canScrollLeft ? "is-disabled" : ""}`}
          aria-label="Previous project"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="royal-project-slider-track" ref={sliderRef}>
          {projects.map((project, index) => (
            <Link href="/portfolio" className="royal-project-card royal-project-card-slide lux-card-elevated" key={project.name}>
              <div className="royal-project-img-frame">
                <img src={project.image} alt={`${project.name}, ${project.city}`} />
                <div className="lux-card-top-bar">
                  <span className="lux-card-badge-num">0{index + 1}</span>
                  <span className="lux-card-city-badge">
                    <MapPin size={11} /> {project.city}
                  </span>
                </div>
                <div className="lux-card-glass-tag">
                  <span>{project.tag}</span>
                  <span className="lux-card-dot">•</span>
                  <span>{project.area}</span>
                </div>
                <i className="royal-project-arrow lux-card-hover-arrow">
                  <ArrowUpRight size={16} />
                </i>
              </div>

              <div className="royal-project-info lux-card-body-enhanced">
                <div className="lux-card-header-row">
                  <span className="royal-project-city lux-city-gold">{project.city}</span>
                  <span className="royal-project-year lux-year-pill">{project.year}</span>
                </div>
                <h3 className="lux-card-title">{project.name}</h3>
                <div className="lux-card-footer-cta">
                  <span>Explore project</span>
                  <ArrowUpRight size={14} />
                </div>
              </div>
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleScroll("right")}
          disabled={!canScrollRight}
          className={`royal-slider-nav royal-slider-next ${!canScrollRight ? "is-disabled" : ""}`}
          aria-label="Next project"
        >
          <ArrowRight size={18} />
        </button>
      </div>

      <div className="royal-projects-cta flex justify-center items-center mt-12 mb-4">
        <Link
          href="/portfolio"
          className="group relative inline-flex items-center justify-center gap-3.5 px-9 py-4 rounded-full bg-gradient-to-r from-[#2b123c] via-[#441a5c] to-[#2b123c] border border-[#c9a24d]/50 text-white text-xs font-bold tracking-[0.15em] uppercase no-underline shadow-[0_14px_35px_rgba(43,18,60,0.22)] hover:shadow-[0_20px_45px_rgba(113,48,142,0.4),0_0_25px_rgba(201,162,77,0.45)] hover:border-[#c9a24d] hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 lux-btn-gold-glow"
        >
          <span className="relative z-10 text-white font-bold">VIEW ALL PROJECTS</span>
          <i className="relative z-10 w-7 h-7 rounded-full bg-white/15 text-[#c9a24d] flex items-center justify-center transition-all duration-300 group-hover:bg-[#c9a24d] group-hover:text-[#2b123c] group-hover:translate-x-1 lux-btn-icon-bubble">
            <ArrowRight size={15} />
          </i>
        </Link>
      </div>
    </section>
  );
}

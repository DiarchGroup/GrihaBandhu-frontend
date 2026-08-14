"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from "lucide-react";

interface Project {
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
            <Link href="/portfolio" className="lux-portfolio-card royal-project-card-slide" key={project.name} style={{ textDecoration: 'none', flexShrink: 0 }}>
              <div className="lux-portfolio-image">
                <img src={project.image} alt={`${project.name}, ${project.city}`} />
              </div>
              <div className="lux-portfolio-meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%' }}>
                <span style={{ marginBottom: '4px' }}>0{index + 1} · {project.city}</span>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <h2>{project.name}</h2>
                  <p>{project.tag}</p>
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
          className="group relative inline-flex h-14 items-center justify-center gap-3 px-8 rounded-full bg-[#C9A45C] hover:bg-[#b89552] text-[#160e19] text-[13px] font-bold tracking-[0.1em] uppercase no-underline shadow-[0_8px_20px_rgba(201,164,92,0.15)] hover:shadow-[0_12px_24px_rgba(201,164,92,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
        >
          <span className="relative z-10 text-[#160e19]">VIEW ALL PROJECTS</span>
          <i className="relative z-10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1">
            <ArrowRight size={16} className="text-[#160e19]" />
          </i>
        </Link>
      </div>
    </section>
  );
}

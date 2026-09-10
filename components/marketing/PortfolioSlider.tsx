"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from "lucide-react";

interface Project {
  city: string;
  name: string;
  image: string;
  year: string;
  tag: string;
  area: string;
  address: string;
}

const projects: Project[] = [
  {
    city: "Patna",
    name: "Aangan Niwas",
    image: "/images/construction_house_1.jpg",
    year: "2026",
    tag: "Architecture · Build",
    area: "6,400 sq.ft",
    address: "House No. 28, Vasant Vihar Colony opp. Tapasya Complex, Boring Road Patna, Bihar 800001",
  },
  {
    city: "Ranchi",
    name: "Vanya Villa",
    image: "/images/construction_house_2.jpg",
    year: "2026",
    tag: "Turnkey Residence",
    area: "8,200 sq.ft",
    address: "Floor no. 4, Unit No. 4010 & 4011, Skyline Building, Kadru, Ranchi, Jharkhand - 834 002.",
  },
  {
    city: "Delhi",
    name: "Surya Kiran",
    image: "/images/construction_house_3.jpg",
    year: "2027",
    tag: "Architecture · Interiors",
    area: "5,800 sq.ft",
    address: "Corporate Office: 3rd Floor, Community Center Commercial Complex Industrial Area, Okhla Phase 1 New Delhi - 110020.",
  },
  {
    city: "Greater Patna",
    name: "Ganga Heights",
    image: "/images/construction_house_4.jpg",
    year: "2027",
    tag: "High-Rise Residential",
    area: "45,000 sq.ft",
    address: "Sector 4, Greater Patna Township, Patna, Bihar",
  },
  {
    city: "South Delhi",
    name: "Kailash Residence",
    image: "/images/construction_house_5.jpg",
    year: "2028",
    tag: "Luxury Villa",
    area: "12,000 sq.ft",
    address: "Block B, Greater Kailash 2, New Delhi",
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
            <Link href="/portfolio" className="lux-portfolio-card royal-project-card-slide group" key={project.name} style={{ textDecoration: 'none', flexShrink: 0 }}>
              <div className="lux-portfolio-image relative overflow-hidden">
                <Image
                  src={project.image}
                  alt={`${project.name}, ${project.city}`}
                  fill
                  sizes="(max-width: 768px) 85vw, 420px"
                  className="object-cover"
                />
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
        <div className="group relative rounded-full p-[1px] inline-flex overflow-hidden transition-all duration-300 shadow-[0_0_15px_rgba(0,0,0,0.4)] hover:shadow-[0_0_30px_rgba(201,164,92,0.15)] hover:-translate-y-[1px]">
          {/* Subtle Champagne-Gold Border Gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#DFB973]/20 via-[#C9A45C]/60 to-[#9F7E3B]/20 opacity-70 group-hover:opacity-100 transition-opacity duration-300" />
          
          <Link
            href="/portfolio"
            className="relative z-10 h-12 bg-[#0a0a0a] rounded-full flex items-center justify-center px-8 gap-3 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A45C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            {/* Alternative Hover Treatment: Left-to-right warm gold fill */}
            <div className="absolute top-0 -left-[100%] w-[100%] h-full bg-gradient-to-r from-transparent to-[#C9A45C]/10 group-hover:left-0 transition-all duration-500 ease-out" />

            {/* Luxury Metallic Light Sweep */}
            <div 
              className="absolute top-0 -left-[50%] w-[100%] h-full bg-gradient-to-r from-transparent via-[#C9A45C]/[0.05] to-transparent group-hover:via-[#C9A45C]/[0.1]"
              style={{ animation: 'metallicShine 6s cubic-bezier(0.4, 0, 0.2, 1) infinite' }}
            />

            <span className="relative z-10 font-sans text-[12px] font-medium tracking-[0.2em] text-[#F5F1E8]/90 group-hover:text-white uppercase transition-colors pt-[2px]">
              VIEW ALL PROJECTS
            </span>
            
            <i className="relative z-10 flex items-center justify-center transition-transform duration-300 ease-out group-hover:translate-x-1.5">
              <ArrowRight size={14} className="text-[#C9A45C] opacity-90 group-hover:opacity-100 transition-opacity" />
            </i>
          </Link>
        </div>

        <style dangerouslySetInnerHTML={{__html: `
          @keyframes metallicShine {
            0% { transform: translateX(-100%) skewX(-15deg); }
            20% { transform: translateX(200%) skewX(-15deg); }
            100% { transform: translateX(200%) skewX(-15deg); }
          }
        `}} />
      </div>
    </section>
  );
}

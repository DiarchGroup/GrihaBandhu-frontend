"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";

interface WelcomeClientProps {
  user: SessionUser;
  destination: string;
}

export default function WelcomeClient({ user, destination }: WelcomeClientProps) {
  const router = useRouter();
  const [isExiting, setIsExiting] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    setIsLoaded(true);
  }, []);

  // Warm the destination's RSC payload while the user reads this page, so the
  // click doesn't wait on the portal layout's backend calls.
  useEffect(() => {
    router.prefetch(destination);
  }, [router, destination]);

  const handleExplore = () => {
    setIsExiting(true);
    router.push(destination);
  };

  const styleMarkup = `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    @keyframes scaleReveal {
      from {
        opacity: 0;
        transform: scale(1.06);
      }
      to {
        opacity: 1;
        transform: scale(1.02);
      }
    }
    @keyframes ambientGlowOne {
      0%, 100% {
        transform: translate(0, 0) scale(1);
      }
      50% {
        transform: translate(4%, 6%) scale(1.1);
      }
    }
    @keyframes ambientGlowTwo {
      0%, 100% {
        transform: translate(0, 0) scale(1.1);
      }
      50% {
        transform: translate(-6%, -3%) scale(0.98);
      }
    }
    @keyframes textShimmer {
      0%, 100% {
        background-position: 0% 50%;
      }
      50% {
        background-position: 100% 50%;
      }
    }
    @keyframes pulseGlow {
      0%, 100% {
        opacity: 0.4;
      }
      50% {
        opacity: 0.8;
      }
    }

    .animate-fade-in-up {
      animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    .animation-delay-100 {
      animation-delay: 100ms;
    }
    .animation-delay-200 {
      animation-delay: 200ms;
    }
    .animation-delay-300 {
      animation-delay: 300ms;
    }
    .animation-delay-400 {
      animation-delay: 400ms;
    }
    .animation-delay-500 {
      animation-delay: 500ms;
    }
    .animation-delay-600 {
      animation-delay: 600ms;
    }

    .gold-gradient-text {
      background: linear-gradient(135deg, #FFFFFF 15%, #C9A24D 60%, #D7B96E 100%);
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      animation: textShimmer 8s ease infinite;
    }

    .welcome-bg-grid {
      background-image:
        linear-gradient(to right, rgba(255, 255, 255, 0.012) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255, 255, 255, 0.012) 1px, transparent 1px);
      background-size: 60px 60px;
    }
    .premium-cta-shine {
      position: relative;
      overflow: hidden;
    }
    .premium-cta-shine::after {
      content: '';
      position: absolute;
      top: 0;
      left: -150%;
      width: 50%;
      height: 100%;
      background: linear-gradient(
        to right,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0.12) 50%,
        rgba(255, 255, 255, 0) 100%
      );
      transform: skewX(-20deg);
      transition: left 0.7s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .premium-cta-shine:hover::after {
      left: 150%;
    }

    /* Transition exit animations using cubic-bezier(0.22, 1, 0.36, 1) */
    .is-transitioning .heading-welcome {
      transform: translateY(-40px) !important;
      opacity: 0 !important;
      filter: blur(8px) !important;
      transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), filter 500ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 40ms !important;
    }
    .is-transitioning .heading-user {
      transform: translateY(-40px) !important;
      opacity: 0 !important;
      filter: blur(8px) !important;
      transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), filter 500ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 80ms !important;
    }
    .is-transitioning .tagline-welcome {
      transform: translateY(-40px) !important;
      opacity: 0 !important;
      filter: blur(8px) !important;
      transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), filter 500ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 120ms !important;
    }
    .is-transitioning .button-welcome {
      transform: translateY(-40px) !important;
      opacity: 0 !important;
      filter: blur(8px) !important;
      transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), filter 500ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 160ms !important;
    }
    .is-transitioning .bg-image-welcome {
      transform: scale(1.08) !important;
      transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }
    .is-transitioning .bg-overlay-welcome {
      opacity: 0.9 !important;
      transition: opacity 700ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }
    .is-transitioning .bg-luxury-overlay-welcome {
      opacity: 0.95 !important;
    }
    .is-transitioning .logo-welcome {
      opacity: 0 !important;
      transform: scale(0.92) !important;
      transition: opacity 300ms cubic-bezier(0.22, 1, 0.36, 1), transform 300ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 500ms !important;
    }
    .is-transitioning .header-welcome {
      opacity: 0 !important;
      transition: opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 500ms !important;
    }
    .is-transitioning .footer-welcome {
      opacity: 0 !important;
      transition: opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      transition-delay: 400ms !important;
    }
    @keyframes lightSweepTransition {
      0% {
        background-position: -150% -150%;
        opacity: 0;
      }
      15% {
        opacity: 1;
      }
      85% {
        opacity: 1;
      }
      100% {
        background-position: 150% 150%;
        opacity: 0;
      }
    }
    .bg-light-sweep-welcome {
      background: linear-gradient(135deg, transparent 40%, rgba(216, 180, 90, 0.08) 50%, transparent 60%);
      background-size: 250% 250%;
      background-position: -150% -150%;
      opacity: 0;
      pointer-events: none;
    }
    .is-transitioning .bg-light-sweep-welcome {
      animation: lightSweepTransition 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @media (prefers-reduced-motion: reduce) {
      .is-transitioning .heading-welcome,
      .is-transitioning .heading-user,
      .is-transitioning .tagline-welcome,
      .is-transitioning .button-welcome,
      .is-transitioning .header-welcome,
      .is-transitioning .logo-welcome,
      .is-transitioning .footer-welcome {
        transform: none !important;
        filter: none !important;
        opacity: 0 !important;
        transition: opacity 400ms linear !important;
        transition-delay: 0ms !important;
      }
      .is-transitioning .bg-image-welcome {
        transform: none !important;
        transition: none !important;
      }
      .is-transitioning .bg-light-sweep-welcome {
        animation: none !important;
      }
    }
  `;

  return (
    <div className={`relative min-h-screen w-full bg-[#1B1023] text-white overflow-hidden font-satoshi ${isExiting ? "is-transitioning" : ""}`}>
      <style dangerouslySetInnerHTML={{ __html: styleMarkup }} />


      {isExiting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-4" style={{ animation: "fadeInUp 400ms ease-out 500ms forwards", opacity: 0 }}>
            <span
              className="size-7 animate-spin rounded-full border-2 border-[#C9A24D]/25 border-t-[#C9A24D]"
              aria-hidden="true"
            />
            <p className="font-mono text-[10px] tracking-[0.25em] font-bold text-neutral-300 uppercase">
              Loading dashboard
            </p>
          </div>
        </div>
      )}

      {}
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full opacity-[0.018] pointer-events-none z-[1] mix-blend-overlay">
        <filter id="noiseFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noiseFilter)" />
      </svg>

      {}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src="/images/luxury_villa_landscape.webp"
          alt=""
          className={`w-full h-full object-cover select-none filter blur-[8px] transition-transform duration-[6000ms] ease-out contrast-[1.05] saturate-[0.88] brightness-[0.25] opacity-80 bg-image-welcome ${isLoaded ? "scale-[1.02]" : "scale-[1.08]"}`}
        />
        {/* Blending overlays and vignette */}
        <div className="absolute inset-0 bg-[#1B1023]/82 mix-blend-multiply transition-opacity duration-700 bg-overlay-welcome" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1B1023] via-[#1B1023]/45 to-[#1B1023]/85 transition-opacity duration-700 bg-overlay-welcome" />

        {/* Premium Luxury dark emerald overlay */}
        <div className="absolute inset-0 bg-[#1B1023] opacity-0 pointer-events-none transition-opacity duration-500 ease-out z-[9] bg-luxury-overlay-welcome" />

        {/* Golden light sweep overlay */}
        <div className="absolute inset-0 z-[8] pointer-events-none overflow-hidden bg-light-sweep-welcome" />
      </div>

      {/* AMBIENT BACKGROUND GLOWS & FINE GRID */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Glow 1 (Emerald spotlight) */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] rounded-full bg-[#47205D]/22 blur-[120px]"
          style={{ animation: "ambientGlowOne 20s ease-in-out infinite" }}
        />
        {/* Glow 2 (Gold spotlight behind centered text) */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] rounded-full bg-[#D7B96E]/4 blur-[130px]"
          style={{ animation: "ambientGlowTwo 25s ease-in-out infinite" }}
        />

        {/* Vignette overlay */}
        <div className="absolute inset-0 bg-radial-vignette pointer-events-none" style={{ background: "radial-gradient(circle, transparent 60%, rgba(5, 23, 17, 0.4) 100%)" }} />
      </div>

      {/* GENERAL CONTAINER */}
      <div className="relative z-10 min-h-screen flex flex-col justify-between max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 py-8">

        {/* TOP HEADER */}
        <header className="w-full flex justify-between items-center opacity-0 animate-fade-in-up header-welcome">
          <div className="flex items-center gap-2">
            <img src="/grihabandhu-blue-gold-logo.webp" alt="GrihaBandhu Logo" className="h-10 sm:h-14 w-auto object-contain logo-welcome" />
          </div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C9A24D] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C9A24D]"></span>
            </span>
            <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.25em] font-bold text-neutral-300">SECURE SESSION</span>
          </div>
        </header>

        {/* MIDDLE CONTENT AREA */}
        <div className="flex-1 flex items-center justify-center w-full my-6 relative z-10">

          {/* CENTERED HERO TEXT */}
          <div className="flex flex-col justify-center items-center text-center max-w-3xl w-full mx-auto">

            {/* Main Heading Group */}
            <div className="space-y-3 sm:space-y-4">
              <div className="opacity-0 animate-fade-in-up animation-delay-200 heading-welcome">
                <span
                  className="font-light italic text-base sm:text-lg tracking-[0.1em] text-[#F7F5F2]/80"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  Welcome to
                </span>
              </div>

              <div
                className="opacity-0 animate-fade-in-up animation-delay-300 text-5xl sm:text-7xl lg:text-[92px] leading-[1.05] text-[#F7F5F2] heading-welcome"
                style={{
                  fontFamily: '"Bodoni 72", Didot, "Bodoni MT", "Times New Roman", serif',
                  fontWeight: 400,
                  letterSpacing: "-0.025em",
                }}
              >
                GrihaBandhu
              </div>

              <div className="opacity-0 animate-fade-in-up animation-delay-400 heading-user">
                <span
                  className="font-medium text-4xl sm:text-6xl lg:text-[76px] tracking-wide leading-[1.2] text-[#C9A24D]"
                  style={{ fontFamily: '"Hello Paris Script", "Hello Paris Signature", "Hello Paris", "Snell Roundhand", "Apple Chancery", cursive' }}
                >
                  {user.name}
                </span>
              </div>
            </div>

            {/* Tagline */}
            <p
              className="opacity-0 animate-fade-in-up animation-delay-500 text-sm sm:text-base text-[#F7F5F2]/70 font-serif font-light italic tracking-wider leading-relaxed max-w-[520px] mt-8 text-center mx-auto tagline-welcome"
              style={{ fontFamily: '"Canela", "Playfair Display", Georgia, serif' }}
            >
              Your journey to smarter property management starts here.
            </p>

            {/* CTA Button */}
            <div className="opacity-0 animate-fade-in-up animation-delay-600 mt-12 flex flex-col items-center w-full button-welcome">
              <button
                onClick={handleExplore}
                className={`premium-cta-shine group relative flex flex-row flex-nowrap items-center justify-center gap-3 bg-[#F7F5F2] hover:bg-[#FAF9F6] border border-[#C9A24D] hover:border-[#D7B96E] px-9 sm:px-10 rounded-full cursor-pointer shadow-[0_2px_12px_rgba(205,170,93,0.06)] hover:shadow-[0_6px_20px_rgba(205,170,93,0.16)] transition-all ease-in-out transform active:translate-y-0 w-auto min-w-[220px] whitespace-nowrap ${isExiting ? "scale-[0.98] pointer-events-none" : "hover:scale-[1.02] hover:-translate-y-0.5"}`}
                style={{
                  height: "52px",
                  fontFamily: '"Butler", "Playfair Display", "Canela", Georgia, serif',
                  transitionDuration: isExiting ? "120ms" : "400ms"
                }}
              >
                <span className="text-[#2B123C] text-[16px] sm:text-[17px] font-medium tracking-wide">
                  Explore Dashboard
                </span>
                <ArrowRight
                  className={`size-4.5 stroke-[1.25] text-[#2B123C] transition-transform ease-in-out transform ${isExiting ? "translate-x-1" : "group-hover:translate-x-1"}`}
                  style={{ transitionDuration: isExiting ? "120ms" : "400ms" }}
                />
              </button>
            </div>

          </div>

        </div>

        {/* BOTTOM FOOTER */}
        <footer className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 text-[9px] font-mono font-bold text-neutral-500 tracking-[0.2em] uppercase opacity-0 animate-fade-in-up animation-delay-600 footer-welcome">
          <div>© 2026 GRIHABANDHU. ALL RIGHTS RESERVED.</div>
          <div className="flex items-center gap-1.5 text-neutral-400">
            <span>RERA REGISTERED · GRB-BIHAR-2026</span>
          </div>
        </footer>

      </div>
    </div>
  );
}

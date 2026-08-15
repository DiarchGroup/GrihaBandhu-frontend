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
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    setIsLoaded(true);
  }, []);

  // Warm the destination's RSC payload while the user reads this page, so the
  // click doesn't wait on the portal layout's backend calls.
  useEffect(() => {
    router.prefetch(destination);
  }, [router, destination]);

  const isNewUser = !user.orgRoles || user.orgRoles.length === 0;

  const handleExplore = () => {
    router.push(isNewUser ? "/ai-planner" : destination);
  };

  const styleMarkup = `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes kenBurns {
      from { transform: scale(1.0); }
      to { transform: scale(1.02); }
    }
    @keyframes slowPulse {
      0%, 100% { opacity: 0.3; transform: scale(0.95); }
      50% { opacity: 0.8; transform: scale(1.05); }
    }
    @keyframes floatParticles {
      from { background-position: 0 0; }
      to { background-position: 0 -200%; }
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
      animation: fadeInUp 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .animate-fade-in {
      animation: fadeIn 800ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .animate-ken-burns {
      animation: kenBurns 20s ease-out forwards;
    }
    .floating-particles {
      background-image: radial-gradient(#ffffff 1px, transparent 1px);
      background-size: 50px 50px;
      opacity: 0.02;
      animation: floatParticles 120s linear infinite;
    }

    .animation-delay-100 { animation-delay: 100ms; }
    .animation-delay-200 { animation-delay: 200ms; }
    .animation-delay-300 { animation-delay: 300ms; }
    .animation-delay-400 { animation-delay: 400ms; }
    .animation-delay-500 { animation-delay: 500ms; }
    .animation-delay-600 { animation-delay: 600ms; }
    .animation-delay-700 { animation-delay: 700ms; }
    .animation-delay-800 { animation-delay: 800ms; }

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
  `;

  return (
    <div className={`relative min-h-screen w-full overflow-hidden bg-black font-sans flex flex-col`}>
      <style dangerouslySetInnerHTML={{ __html: styleMarkup }} />

      {}
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full opacity-[0.018] pointer-events-none z-[1] mix-blend-overlay">
        <filter id="noiseFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noiseFilter)" />
      </svg>

      {}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#05020a]">
        <div className="absolute inset-0 floating-particles z-10 mix-blend-overlay" />
        <img
          src="/images/luxury_villa_landscape.webp"
          alt=""
          className={`w-full h-full object-cover select-none filter blur-[4px] contrast-[1.05] saturate-[0.88] brightness-[0.4] opacity-80 bg-image-welcome ${isLoaded ? "animate-ken-burns" : "scale-[1.02]"}`}
        />
        {/* Blending overlays and vignette */}
        <div className="absolute inset-0 bg-[#0a0510]/60 mix-blend-multiply transition-opacity duration-[2000ms] ease-out bg-overlay-welcome" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05020a] via-[#05020a]/40 to-[#05020a]/70 transition-opacity duration-[2000ms] ease-out bg-overlay-welcome" />

        {/* Premium Luxury dark overlay */}
        <div className="absolute inset-0 bg-[#000000] opacity-0 pointer-events-none transition-opacity duration-1000 ease-out z-[9] bg-luxury-overlay-welcome" />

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

        {/* Ambient atmospheric blur directly behind text */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-black/10 blur-[80px] rounded-[100%]" />

        {/* Vignette overlay */}
        <div className="absolute inset-0 pointer-events-none mix-blend-multiply opacity-90" style={{ background: "radial-gradient(circle at center, transparent 35%, #000 100%)" }} />
      </div>

      {/* GENERAL CONTAINER */}
      <div className="relative z-10 min-h-screen w-full flex flex-col justify-between max-w-7xl mx-auto px-8 sm:px-16 lg:px-20 py-10 sm:py-16">

        {/* TOP HEADER */}
        <header className="w-full flex justify-between items-center">
          <div className="flex items-center gap-2 opacity-0 animate-fade-in animation-delay-100 header-welcome">
            <img src="/grihabandhu-blue-gold-logo.webp" alt="GrihaBandhu Logo" className="h-9 sm:h-11 w-auto object-contain logo-welcome" />
          </div>
          <div className="flex items-center gap-4 opacity-0 animate-fade-in animation-delay-200">
            <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2 items-center justify-center">
              <span className="absolute inline-flex h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-[#C9A24D]" style={{ animation: 'slowPulse 3s infinite ease-in-out' }}></span>
              <span className="relative inline-flex rounded-full h-1 w-1 sm:h-1.5 sm:w-1.5 bg-[#C9A24D]"></span>
            </span>
            <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.4em] font-medium text-[#F7F5F2]/40 mt-0.5">SECURE SESSION</span>
          </div>
        </header>

        {/* MIDDLE CONTENT AREA */}
        <div className="flex-1 flex items-center justify-center w-full my-16 relative z-10">

          {/* CENTERED HERO TEXT */}
          <div className="flex flex-col justify-center items-center text-center max-w-4xl w-full mx-auto">

            {/* Main Heading Group */}
            <div className="flex flex-col items-center">
              <div className="opacity-0 animate-fade-in-up animation-delay-300 heading-welcome mb-6 sm:mb-8">
                <span
                  className="font-light italic text-[17px] sm:text-[19px] tracking-[0.18em] text-[#F7F5F2]/80"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  Welcome to
                </span>
              </div>

              <div
                className="opacity-0 animate-fade-in-up animation-delay-400 text-6xl sm:text-7xl lg:text-[100px] leading-[1] text-[#F7F5F2] heading-welcome"
                style={{
                  fontFamily: '"Bodoni 72", Didot, "Bodoni MT", "Times New Roman", serif',
                  fontWeight: 400,
                  letterSpacing: "-0.035em",
                  textShadow: "0 8px 30px rgba(0,0,0,0.4), 0 0 40px rgba(255,255,255,0.05)"
                }}
              >
                GrihaBandhu
              </div>

              <div className="opacity-0 animate-fade-in-up animation-delay-500 heading-user mt-10 sm:mt-12">
                <span
                  className="font-medium text-5xl sm:text-7xl lg:text-[84px] tracking-[0.02em] leading-[1.2] text-[#C9A24D]"
                  style={{ 
                    fontFamily: '"Hello Paris Script", "Hello Paris Signature", "Hello Paris", "Snell Roundhand", "Apple Chancery", cursive',
                    textShadow: "0 4px 20px rgba(201,162,77,0.15)"
                  }}
                >
                  {user.name}
                </span>
              </div>
            </div>

            {/* Tagline */}
            <p
              className="opacity-0 animate-fade-in-up animation-delay-600 text-[15px] sm:text-[17px] text-[#F7F5F2]/70 font-serif font-light italic tracking-[0.06em] leading-[2] max-w-[480px] mt-16 mb-10 text-center mx-auto tagline-welcome"
              style={{ fontFamily: '"Canela", "Playfair Display", Georgia, serif' }}
            >
              Your journey to smarter property management starts here.
            </p>

            {/* CTA Button */}
            <div className="opacity-0 animate-fade-in-up animation-delay-700 flex flex-col items-center w-full button-welcome">
              <button
                onClick={handleExplore}
                className={`premium-cta-shine group relative flex flex-row flex-nowrap items-center justify-center gap-3 bg-white/10 backdrop-blur-md hover:bg-white/20 border border-white/20 hover:border-white/40 px-8 sm:px-10 py-3 sm:py-3.5 rounded-[40px] cursor-pointer shadow-[0_8px_32px_rgba(0,0,0,0.25)] transition-all duration-300 ease-out transform active:translate-y-0 w-auto min-w-[200px] whitespace-nowrap hover:-translate-y-[2px]`}
                style={{
                  fontFamily: '"Butler", "Playfair Display", "Canela", Georgia, serif'
                }}
              >
                <span className="text-white text-[15px] sm:text-[16px] font-medium tracking-wide">
                  {isNewUser ? "Explore AI Planner" : "Explore Dashboard"}
                </span>
                <ArrowRight
                  className={`size-4 stroke-[1.2] text-white transition-transform duration-300 ease-out transform group-hover:translate-x-1`}
                />
              </button>
            </div>

          </div>

        </div>

        {/* BOTTOM FOOTER */}
        <footer className="w-full flex flex-col items-center justify-center gap-3 text-[8px] sm:text-[9px] font-mono font-bold text-[#F7F5F2]/30 tracking-[0.4em] uppercase opacity-0 animate-fade-in animation-delay-800 footer-welcome">
          <div>© 2026 GRIHABANDHU. ALL RIGHTS RESERVED.</div>
          <div className="opacity-70">
            RERA REGISTERED · GRB-BIHAR-2026
          </div>
        </footer>

      </div>
    </div>
  );
}

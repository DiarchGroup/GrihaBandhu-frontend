"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";
import { updateUserPreferences } from "@/lib/me";
import { loginUrl } from "@/lib/login";

interface WelcomeClientProps {
  user: SessionUser;
  destination: string;
}

function markWelcomeSeen(userId?: string) {
  // Update backend preference so future logins skip landing page
  updateUserPreferences({ skipLandingPage: true }).catch(() => {});

  // Set 1-year cookies and localStorage
  if (typeof window !== "undefined") {
    try {
      document.cookie = "pref_skip_landing=true; path=/; max-age=31536000; SameSite=Lax";
      if (userId) {
        document.cookie = `gb_welcome_seen_${userId}=1; path=/; max-age=31536000; SameSite=Lax`;
        localStorage.setItem(`gb_welcome_seen_${userId}`, "true");
      }
    } catch {}
  }
}

export default function WelcomeClient({ user, destination }: WelcomeClientProps) {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });

  useEffect(() => {
    // If the returning user already has seen the welcome screen, route directly to dashboard
    if (typeof window !== "undefined" && user?.id) {
      const seen = localStorage.getItem(`gb_welcome_seen_${user.id}`);
      if (seen === "true" || user.skipLandingPage === true) {
        router.replace(destination);
        return;
      }
    }

    setIsMounted(true);
    router.prefetch(destination);

    // Record that the user has seen this welcome page for the very first time
    markWelcomeSeen(user?.id);

    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      setMousePosition({ x, y });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [router, destination, user?.id, user?.skipLandingPage]);

  const targetRoute = destination;

  const handleExplore = () => {
    markWelcomeSeen(user?.id);
    router.push(targetRoute);
  };

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-between bg-black relative overflow-hidden font-sans selection:bg-primary/30 selection:text-primary">
      
      {/* Background Layers */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Subtle Cinematic Background Image */}
        <div className={`absolute inset-0 transition-transform duration-[20s] ease-out ${isMounted ? 'scale-105' : 'scale-100'}`}>
          <img
            src="/images/hero-villa-construction.webp"
            alt=""
            className="w-full h-full object-cover opacity-40 filter blur-[2px] saturate-50 contrast-125"
          />
        </div>

        {/* Vignette & Gradient Overlays to keep it predominantly black */}
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_black_100%)] opacity-80" />

        {/* Soft Noise Texture */}
        <div 
          className="absolute inset-0 opacity-[0.03] mix-blend-screen"
          style={{ backgroundImage: 'url("/images/noise.png")', backgroundRepeat: 'repeat' }} 
        />
        
        {/* Subtle Architectural Lines (Optional faint grid) */}
        <div className="absolute inset-0 opacity-[0.02]"
             style={{ 
               backgroundImage: 'linear-gradient(to right, #C9A45C 1px, transparent 1px), linear-gradient(to bottom, #C9A45C 1px, transparent 1px)', 
               backgroundSize: '120px 120px' 
             }} 
        />

        {/* Ambient Gold/Amber Lighting with Subtle Parallax */}
        <div 
          className="absolute w-[500px] h-[500px] rounded-full blur-[60px] mix-blend-screen transition-transform duration-1000 ease-out pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(201,164,92,0.2) 0%, rgba(201,164,92,0) 60%)',
            left: `${mousePosition.x}%`,
            top: `${mousePosition.y}%`,
            transform: 'translate(-50%, -50%)',
          }}
        />
        
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-[radial-gradient(ellipse_at_top,_rgba(201,164,92,0.06),_transparent_60%)]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-[radial-gradient(ellipse_at_bottom,_rgba(201,164,92,0.04),_transparent_60%)]" />
      </div>

      {/* Header */}
      <header className="w-full flex justify-between items-center px-8 sm:px-12 lg:px-20 py-10 relative z-10 transition-opacity duration-1000 delay-300">
        <div className="flex items-center">
          <Link
            href="/"
            prefetch={false}
            onClick={(e) => {
              try {
                document.cookie = "from_logo=1; path=/; max-age=60";
              } catch {}
              e.preventDefault();
              window.location.href = "/";
            }}
            aria-label="GrihaBandhu home"
            className="flex items-center select-none hover:opacity-90 transition-opacity cursor-pointer"
          >
            <img 
              src="/grihabandhu-blue-gold-logo.webp" 
              alt="GrihaBandhu" 
              className="h-9 sm:h-10 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity" 
            />
          </Link>
        </div>
        
        <div className="flex items-center gap-3 bg-white/[0.02] border border-white/[0.05] px-4 py-2 rounded-full backdrop-blur-sm">
          <span className="relative flex h-2 w-2 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-50"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
          </span>
          <span className="font-mono text-[10px] tracking-[0.25em] font-medium text-muted-foreground uppercase pt-0.5">
            Secure Session
          </span>
        </div>
      </header>

      {/* Hero Content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 relative z-10 w-full max-w-5xl">
        
        {/* Animated Staggered Group */}
        <div className={`flex flex-col items-center transition-all duration-1000 ease-out transform ${isMounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
          <span 
            className="italic text-xl sm:text-2xl text-muted-foreground/80 mb-6 font-light tracking-wide"
            style={{ fontFamily: '"Canela", "Playfair Display", Georgia, serif' }}
          >
            Welcome to
          </span>
          
          <h1 
            className="text-6xl sm:text-7xl lg:text-[110px] leading-[0.95] text-foreground tracking-[-0.03em] mb-12 drop-shadow-lg"
            style={{ fontFamily: '"Bodoni 72", Didot, "Bodoni MT", "Times New Roman", serif' }}
          >
            GrihaBandhu
          </h1>
        </div>

        <div className={`flex flex-col items-center transition-all duration-1000 delay-150 ease-out transform ${isMounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
          <span 
            className="text-5xl sm:text-6xl lg:text-7xl text-primary font-medium tracking-tight mb-8"
            style={{ fontFamily: '"Hello Paris Script", "Hello Paris Signature", "Hello Paris", "Snell Roundhand", "Apple Chancery", cursive', textShadow: "0 4px 20px rgba(201,162,77,0.15)" }}
          >
            {user.name}
          </span>
          
          <p 
            className="text-base sm:text-lg text-muted-foreground/90 max-w-md mx-auto mb-16 leading-relaxed font-light tracking-wide"
            style={{ fontFamily: '"Canela", "Playfair Display", Georgia, serif' }}
          >
            Your journey to smarter property management starts here.
          </p>
        </div>

        <div className={`transition-all duration-1000 delay-300 ease-out transform ${isMounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
          <div className="group relative rounded-full p-[1px] w-[280px] sm:w-[300px] h-[50px] sm:h-[54px] shadow-[0_0_15px_rgba(0,0,0,0.5)] hover:shadow-[0_0_25px_rgba(201,164,92,0.12)] hover:-translate-y-[1px] transition-all duration-300 ease-out overflow-hidden">
            {/* Animated Gradient Border */}
            <div 
              className="absolute inset-0 z-0 bg-[linear-gradient(90deg,rgba(201,164,92,0.1)_0%,rgba(201,164,92,0.4)_50%,rgba(201,164,92,0.1)_100%)] bg-[length:200%_auto] group-hover:opacity-100 opacity-70 transition-opacity duration-300"
              style={{ animation: 'borderFlow 4s linear infinite' }}
            />
            
            <button
              onClick={handleExplore}
              className="relative z-10 w-full h-full bg-[#0a0a0a] rounded-full flex items-center justify-between px-6 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              {/* Continuous Luxury Shine */}
              <div 
                className="absolute top-0 -left-[50%] w-[100%] h-full bg-gradient-to-r from-transparent via-[#C9A45C]/[0.07] to-transparent group-hover:via-[#C9A45C]/[0.1]"
                style={{ animation: 'luxuryShine 5s cubic-bezier(0.4, 0, 0.2, 1) infinite' }}
              />

              {/* Sparkle Icon */}
              <div className="flex items-center justify-center w-5">
                <Sparkles className="w-4 h-4 text-primary opacity-80 group-hover:opacity-100 group-hover:brightness-110 transition-all duration-300" />
              </div>
              
              {/* Text */}
              <span className="font-sans text-[11px] sm:text-[12px] font-medium tracking-[0.18em] text-[#F5F1E8] uppercase flex-1 text-center mt-[1px]">
                Explore Dashboard
              </span>
              
              {/* Arrow */}
              <div className="flex items-center justify-center w-5">
                <ArrowRight className="w-4 h-4 text-primary transition-transform duration-300 ease-out group-hover:translate-x-1" />
              </div>
            </button>
          </div>
          
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes borderFlow {
              0% { background-position: 0% 50%; }
              50% { background-position: 100% 50%; }
              100% { background-position: 0% 50%; }
            }
            @keyframes luxuryShine {
              0% { transform: translateX(-100%) skewX(-15deg); }
              20% { transform: translateX(200%) skewX(-15deg); }
              100% { transform: translateX(200%) skewX(-15deg); }
            }
          `}} />
        </div>
      </div>



      {/* Footer */}
      <footer className={`w-full flex flex-col sm:flex-row items-center justify-between px-8 sm:px-12 lg:px-20 pb-10 relative z-10 transition-all duration-1000 delay-500 ease-out transform ${isMounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
        <div className="font-mono text-[9px] sm:text-[10px] text-muted-foreground/50 tracking-[0.2em] uppercase mb-2 sm:mb-0">
          © {new Date().getFullYear()} GRIHABANDHU. ALL RIGHTS RESERVED.
        </div>
        <div className="font-mono text-[9px] sm:text-[10px] text-muted-foreground/40 tracking-[0.2em] uppercase">
          RERA REGISTERED · GRB-BIHAR-2026
        </div>
      </footer>
    </main>
  );
}


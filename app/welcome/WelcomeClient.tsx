"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Sparkles, X } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";
import { updateUserPreferences } from "@/lib/me";
import { loginUrl } from "@/lib/login";

interface WelcomeClientProps {
  user: SessionUser;
  destination: string;
}

export default function WelcomeClient({ user, destination }: WelcomeClientProps) {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });
  const [showModal, setShowModal] = useState(true);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    router.prefetch(destination);
    router.prefetch("/ai-planner");

    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      setMousePosition({ x, y });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [router, destination]);

  const isNewUser = !user.orgRoles || user.orgRoles.length === 0;
  const targetRoute = isNewUser ? "/ai-planner" : destination;

  const handleTogglePreference = (newVal: boolean) => {
    setErrorMessage(null);
    setDontShowAgain(newVal);

    // Non-blocking optimistic update with background persistence
    updateUserPreferences({ skipLandingPage: newVal }).then((res) => {
      if (!res.success) {
        if (res.status === 401) {
          window.location.href = loginUrl();
          return;
        }
        setErrorMessage(res.error || "Network error. Failed to save preference. Please try again.");
        setDontShowAgain(!newVal); // revert on failure
      }
    });
  };

  const handleConfirmPreference = () => {
    setErrorMessage(null);
    setShowModal(false);

    if (dontShowAgain) {
      updateUserPreferences({ skipLandingPage: true }).catch(() => {});
    }
  };

  const handleDismissModal = () => {
    setErrorMessage(null);
    setShowModal(false);

    if (dontShowAgain) {
      updateUserPreferences({ skipLandingPage: true }).catch(() => {});
    }
  };

  const handleExplore = () => {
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
                {isNewUser ? "Explore AI Planner" : "Explore Dashboard"}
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

      {/* First-Time Login / Preference Popup Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 lg:pt-12 px-4 bg-black/40 transition-all duration-300 animate-in fade-in slide-in-from-top-4">
          <div 
            className="w-full max-w-xl sm:max-w-2xl bg-[#0d0f12] rounded-2xl p-4 sm:p-5 text-foreground relative overflow-hidden font-sans"
            style={{ backgroundImage: 'radial-gradient(circle at top right, rgba(201,164,92,0.08), transparent 70%)' }}
          >
            {/* Bottom-left Decorative Ring Graphic */}
            <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full border border-[#C9A45C]/10 pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full border border-[#C9A45C]/5 pointer-events-none" />

            {/* Top Close Button */}
            <button
              onClick={handleDismissModal}
              className="absolute top-3.5 right-3.5 text-muted-foreground/60 hover:text-foreground p-1.5 rounded-full hover:bg-white/5 transition-colors focus:outline-none z-10"
              aria-label="Close modal"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            {/* Header with Circular Icon & Stacked Text */}
            <div className="flex items-center gap-3.5 mb-3.5 relative z-10">
              <div className="w-9 h-9 rounded-full bg-[#C9A45C]/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.25em] font-semibold text-primary uppercase pt-0.5">
                  Login Preferences
                </span>
                <span className="text-[11px] sm:text-xs text-muted-foreground/60 font-light tracking-wide">
                  Customize your login experience
                </span>
              </div>
            </div>

            {/* Error Toast / Alert */}
            {errorMessage && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-950/60 border border-red-500/30 flex items-start gap-2 text-xs text-red-200 relative z-10">
                <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Checkbox Option */}
            <div 
              onClick={() => handleTogglePreference(!dontShowAgain)}
              className="cursor-pointer select-none mb-3 relative z-10"
            >
              <label className="flex items-start gap-3.5 cursor-pointer">
                <div className="w-9 flex items-center justify-center shrink-0 pt-0.5">
                  <input
                    type="checkbox"
                    id="dont-show-again-checkbox"
                    checked={dontShowAgain}
                    onChange={(e) => handleTogglePreference(e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="h-3.5 w-3.5 rounded border-gray-700 bg-black/50 text-primary focus:ring-primary focus:ring-offset-black transition cursor-pointer"
                  />
                </div>
                <div className="flex-1">
                  <span className="text-xs sm:text-sm font-medium text-foreground block mb-0.5">
                    Don't show this welcome screen again
                  </span>
                  <span className="text-[11px] sm:text-xs text-muted-foreground/60 leading-normal block font-light">
                    Check this to skip the welcome landing page and go straight to your dashboard on future logins.
                  </span>
                </div>
              </label>
            </div>

            {/* Actions */}
            <div className="flex justify-end relative z-10">
              <button
                onClick={handleConfirmPreference}
                className="w-full sm:w-auto min-w-[75px] h-7 py-1 px-3.5 rounded-full bg-gradient-to-r from-[#D4B066] via-[#C9A45C] to-[#B8934B] hover:brightness-110 text-black font-semibold text-[10px] tracking-[0.14em] italic uppercase transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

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


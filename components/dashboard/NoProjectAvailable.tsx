"use client";

import { useState } from "react";
import { RefreshCw, Copy, Check, LogOut, Loader2, HardHat, Sparkles, ArrowLeft } from "lucide-react";
import { logout } from "@/lib/logout";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface NoProjectAvailableProps {
  email?: string;
  phone?: string;
  onRetry?: () => void | Promise<void>;
}

type ContactType = "email" | "phone";

export default function NoProjectAvailable({
  email = "info@grihabandhu.com",
  phone = "+91 90318 45736",
  onRetry,
}: NoProjectAvailableProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedContact, setCopiedContact] = useState<ContactType | null>(null);
  const [showDemo, setShowDemo] = useState(false);
  const router = useRouter();

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await (onRetry?.() ?? window.location.reload());
    } catch {
      setIsRefreshing(false);
    }
  };

  const copyContact = async (type: ContactType, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(type);
      window.setTimeout(() => setCopiedContact(null), 1800);
    } catch {
      setCopiedContact(null);
    }
  };

  return (
    <section
      className="relative isolate flex h-full min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden rounded-[32px] border border-[#ECE6DD] bg-[#FCFAF6] px-4 py-8 font-sans sm:px-8 md:px-16 lg:px-32"
      aria-labelledby="no-project-title"
    >
      <Image
        src="/images/hero-villa-construction.webp"
        alt=""
        fill
        className="pointer-events-none -z-30 object-cover object-center opacity-[0.55]"
        priority
      />
      <div className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(180deg,rgba(32,13,42,0.12)_0%,rgba(25,12,31,0.35)_48%,rgba(14,7,18,0.68)_100%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_40%,rgba(255,247,232,0.28),transparent_42%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-[#130817]/55 to-transparent" aria-hidden="true" />

      {showDemo ? (
        <div className="relative z-10 my-auto flex w-full max-w-[1200px] flex-col items-center justify-center p-6 text-center animate-fadeIn">
          <div className="w-full max-w-[700px] rounded-[32px] border border-white/55 bg-[rgba(253,252,251,0.7)] px-8 py-12 shadow-[0_18px_50px_rgba(25,17,28,0.08)] backdrop-blur-[8px]">
            <div className="flex flex-col items-center justify-center space-y-8">
              {/* Decorative Icon */}
              <div className="relative">
                <div className="absolute inset-0 bg-[#D4A34A]/20 blur-xl rounded-full" />
                <div className="relative bg-white border border-[#ECE6DD] p-5 rounded-[24px] shadow-sm">
                  <HardHat className="size-12 text-[#2B0A45]" strokeWidth={1.5} />
                  <div className="absolute -top-2 -right-2 bg-[#D4A34A] text-white p-1.5 rounded-full shadow-md animate-bounce">
                    <Sparkles className="size-3" />
                  </div>
                </div>
              </div>

              {/* Text Content */}
              <div className="space-y-4">
                <h1 className="font-header text-[36px] md:text-[48px] tracking-[-0.03em] leading-[1.1] text-[#0D0B0E]">
                  Demo Projects are <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2B0A45] to-[#713B92]">Coming Soon</span>
                </h1>
                <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#777179] max-w-[480px] mx-auto">
                  We are currently building a fully immersive, interactive demo environment to let you experience the full power of DiArch's platform without needing an active construction project. 
                </p>
              </div>

              {/* Action */}
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => setShowDemo(false)}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-[14px] border border-[#ECE6DD] bg-white px-6 text-[14px] font-medium tracking-wide text-[#2B123C] shadow-[0_2px_4px_rgba(20,14,22,0.02)] transition-all duration-300 hover:scale-[1.02] hover:border-[#D4A34A]/30 hover:shadow-[0_8px_16px_rgba(212,163,74,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
                >
                  <ArrowLeft className="size-4 text-[#8C858D] transition-colors group-hover:text-[#2B123C]" />
                  Return
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 my-auto flex w-full max-w-[1200px] flex-col items-center gap-6 lg:flex-row lg:items-end lg:justify-between animate-fadeIn">
          <div className="w-full max-w-[600px] rounded-[24px] border border-white/55 bg-[rgba(253,252,251,0.58)] px-5 py-7 text-left shadow-[0_18px_50px_rgba(25,17,28,0.08)] backdrop-blur-[4px] sm:px-12 sm:py-10">
        <div className="mb-6 w-[88px] text-[#2B123C]/35" aria-hidden="true">
          <ConstructionMark />
        </div>

        <h1
          id="no-project-title"
          className="text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#1E1920] sm:text-[36px]"
        >
          No Project Available
        </h1>

        <p className="mt-4 max-w-[460px] text-[13px] leading-6 text-[#777179] sm:text-sm">
          You’re not assigned to an active construction project yet. Contact your administrator if you need access.
        </p>

        <div className="mt-8 border-y border-[#E7E3E7] py-5">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8C858D]">
            Administrator Contact
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-0">
            <ContactCard
              type="email"
              label="Email"
              value={email}
              href={`mailto:${email}`}
              copied={copiedContact === "email"}
              onCopy={() => copyContact("email", email)}
            />
            <ContactCard
              type="phone"
              label="Phone"
              value={phone}
              href={`tel:${phone.replace(/\s+/g, "")}`}
              copied={copiedContact === "phone"}
              onCopy={() => copyContact("phone", phone)}
            />
          </div>
        </div>

        <p className="mt-6 max-w-[490px] text-[12px] leading-5 text-[#777179] sm:text-[13px]">
          Your dashboard will become available automatically once your administrator assigns you to a project.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-[13px] border border-[#D8D3D9] bg-white px-5 text-[13px] font-medium tracking-wide text-[#2D2830] shadow-[0_1px_2px_rgba(20,14,22,0.04)] transition-[border-color,background-color,box-shadow,transform] duration-200 hover:scale-[1.01] hover:border-[#C7C1C8] hover:bg-[#FAF9FA] hover:shadow-[0_4px_10px_rgba(20,14,22,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15 disabled:cursor-wait disabled:opacity-60"
          >
            {isRefreshing ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-4" strokeWidth={1.8} aria-hidden="true" />
            )}
            {isRefreshing ? "Checking Status…" : "Refresh Status"}
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-[13px] border border-[#2B0A45] bg-[#2B0A45] px-5 text-[13px] font-medium tracking-wide text-white shadow-[0_2px_5px_rgba(43,10,69,0.16)] transition-[background-color,box-shadow,transform] duration-200 hover:scale-[1.01] hover:bg-[#1E0632] hover:shadow-[0_5px_12px_rgba(43,10,69,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B0A45]/25"
          >
            <LogOut className="size-4" strokeWidth={1.8} aria-hidden="true" />
            Sign Out
          </button>
          </div>


          <p className="mt-8 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-[#AAA4AB]">
            Secure <span className="mx-1.5">•</span> Reliable <span className="mx-1.5">•</span> Built for Construction
          </p>
        </div>

        <div className="w-full max-w-[300px] shrink-0 rounded-[16px] border border-white/60 bg-[rgba(253,252,251,0.58)] p-5 shadow-lg backdrop-blur-md">
          <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-5 text-[#514A53]">
            <strong className="font-medium text-[#2A252C]">Want to try DiArch?</strong>
          </p>
          <button
            type="button"
            onClick={() => setShowDemo(true)}
            className="inline-flex h-9 w-full items-center justify-center rounded-[10px] bg-[#2B123C] px-5 text-[12px] font-medium tracking-wide text-white shadow-[0_2px_5px_rgba(43,18,60,0.16)] transition-[background-color,transform,box-shadow] duration-200 hover:scale-[1.02] hover:bg-[#1E0C2A] hover:shadow-[0_4px_10px_rgba(43,18,60,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/25"
          >
            Create Demo Project
          </button>
          </div>
        </div>
        </div>
      )}
    </section>
  );
}

function ContactCard({
  type,
  label,
  value,
  href,
  copied,
  onCopy,
}: {
  type: ContactType;
  label: string;
  value: string;
  href: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className={`group flex min-w-0 items-end gap-3 ${type === "phone" ? "sm:border-l sm:border-[#E7E3E7] sm:pl-8" : "sm:pr-8"}`}>
      <a
        href={href}
        className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
      >
        <span className="block text-[11px] text-[#8D878E]">
          {label}
        </span>
        <span className="mt-1 block truncate text-[13px] font-medium text-[#2A252C] sm:text-sm">
          {value}
        </span>
      </a>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`Copy ${label.toLowerCase()} address`}
        className="grid size-8 shrink-0 place-items-center rounded-[8px] text-[#A19BA2] transition-[color,background-color,opacity] duration-200 hover:bg-[#F2F0F2] hover:text-[#514A53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
      >
        {copied ? (
          <Check className="size-3.5 text-[#D4A34A]" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `${label} copied` : ""}
      </span>
    </div>
  );
}

function ConstructionMark() {
  return (
    <svg viewBox="0 0 120 64" className="h-auto w-full" fill="none">
      <path d="M4 59.5h112M24 59V22l22-12 22 12v37M46 10v49M68 30h21v29M89 39h16v20" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 28h10m-10 9h10m-10 9h10m12-25h10m-10 9h10m-10 9h10m12 0h10m-10 9h10m10-2h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M10 50V5m0 0h78M10 5l10 7M10 5 3 12m85-7-6 6M82 11v15m-3 0h6l-3 5-3-5Z" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 17h7l-7 8h7l-7 8h7l-7 8h7" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" />
    </svg>
  );
}

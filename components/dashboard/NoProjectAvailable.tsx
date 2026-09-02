"use client";

import { useState } from "react";
import { RefreshCw, Copy, Check, LogOut, Loader2, ArrowRight } from "lucide-react";
import { logout } from "@/lib/logout";
import Image from "next/image";
import Link from "next/link";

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
    <div className="-mx-4 -mt-6 -mb-12 sm:-mx-8 flex-1 flex flex-col">
      <section
        className="relative isolate flex h-full min-h-[calc(100vh-84px)] w-full flex-1 flex-col items-center justify-center overflow-hidden border-t border-white/[0.04] bg-[#0B0B0C] px-4 py-8 font-sans sm:px-8 md:px-16 lg:px-32"
        aria-labelledby="no-project-title"
      >
      <Image
        src="/images/hero-villa-construction.webp"
        alt=""
        fill
        className="pointer-events-none -z-30 object-cover object-center opacity-30 grayscale mix-blend-luminosity"
        priority
      />
      <div className="lux-dark-bg-overlay" aria-hidden="true" />
      <div className="lux-dark-bg-glow" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-black/80 to-transparent" aria-hidden="true" />

      <div className="relative z-10 my-auto flex w-full max-w-[1200px] flex-col items-center gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="lux-dark-card max-w-[600px]">
          <div className="mb-6 w-[88px] text-[#C9A24D]" aria-hidden="true">
            <ConstructionMark />
          </div>

          <h1
            id="no-project-title"
            className="lux-dark-card-title"
          >
            No Project Available
          </h1>

          <p className="mt-4 max-w-[460px] lux-dark-card-desc">
            You’re not assigned to an active construction project yet. Contact your administrator if you need access.
          </p>

          <div className="mt-8 border-y border-white/[0.04] py-5">
            <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#C9A24D]/70">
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

          <p className="mt-6 max-w-[490px] text-[12px] leading-5 text-white/50 sm:text-[13px]">
            Your dashboard will become available automatically once your administrator assigns you to a project.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              className="lux-btn-gold"
            >
              {isRefreshing ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-4" strokeWidth={2} aria-hidden="true" />
              )}
              {isRefreshing ? "Checking Status…" : "Refresh Status"}
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="lux-btn-dark"
            >
              <LogOut className="size-4" strokeWidth={2} aria-hidden="true" />
              Sign Out
            </button>
          </div>

          <p className="mt-8 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-white/30">
            Secure <span className="mx-1.5">•</span> Reliable <span className="mx-1.5">•</span> Built for Construction
          </p>
        </div>

        <div className="w-full max-w-[300px] shrink-0 rounded-[20px] border border-[#C9A24D]/25 bg-[#0B0B0C]/80 p-5 shadow-[0_20px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 hover:border-[#C9A24D]/40 hover:shadow-[0_0_30px_rgba(201,162,77,0.18)]">
          <div className="flex flex-col gap-3">
            <p className="text-[13px] leading-5 text-white/80">
              <strong className="font-medium !text-white">Want to try DiArch?</strong>
            </p>
            <Link
              href="/demo"
              className="group relative inline-flex h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-white/5 border border-white/10 px-5 text-[12px] font-medium tracking-wide text-white transition-all duration-300 hover:scale-[1.02] hover:bg-[#C9A24D] hover:!text-[#0A0A0B] hover:border-[#C9A24D] hover:font-bold hover:shadow-[0_0_25px_rgba(201,162,77,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/50 cursor-pointer"
            >
              {/* Animated light sheen sweep on hover */}
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
              <span>Create Your Demo Project</span>
              <ArrowRight className="size-3.5 shrink-0 text-[#C9A24D] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#0A0A0B]" />
            </Link>
          </div>
        </div>
      </div>
    </section>
    </div>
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
    <div className={`group flex min-w-0 items-end gap-3 ${type === "phone" ? "sm:border-l sm:border-white/[0.04] sm:pl-8" : "sm:pr-8"}`}>
      <a
        href={href}
        className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
      >
        <span className="block text-[11px] text-white/40">
          {label}
        </span>
        <span className="mt-1 block truncate text-[13px] font-medium text-white sm:text-sm">
          {value}
        </span>
      </a>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`Copy ${label.toLowerCase()} address`}
        className="grid size-8 shrink-0 place-items-center rounded-[8px] text-white/30 transition-[color,background-color,opacity] duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
      >
        {copied ? (
          <Check className="size-3.5 text-[#C9A24D]" aria-hidden="true" />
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

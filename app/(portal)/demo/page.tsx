"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Copy, Check, ArrowLeft, Sparkles, Bell } from "lucide-react";

const ADMIN_EMAIL = "info@grihabandhu.com";

export default function DemoComingSoonPage() {
  const [copied, setCopied] = useState(false);
  const [notified, setNotified] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      className="relative isolate flex min-h-[calc(100dvh-92px)] flex-1 items-center justify-center overflow-hidden rounded-[26px] bg-[#1B0D22] px-4 py-7 font-sans sm:px-6"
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

      <div className="w-full max-w-[600px] rounded-[24px] border border-white/55 bg-[rgba(253,252,251,0.58)] px-6 py-9 text-left shadow-[0_18px_50px_rgba(25,17,28,0.08)] backdrop-blur-[4px] sm:px-12 sm:py-10">
        <div className="grid size-12 place-items-center rounded-full bg-[#2B123C]/[0.06] text-[#2B123C]/70" aria-hidden="true">
          <Sparkles className="size-[22px]" strokeWidth={1.5} />
        </div>

        <h1
          className="mt-6 text-[30px] font-medium leading-[1.12] tracking-[-0.035em] text-[#1E1920] sm:text-[36px]"
        >
          Coming Soon
        </h1>

        <p className="mt-4 max-w-[460px] text-[13px] leading-6 text-[#777179] sm:text-sm">
          We're currently building out interactive demo environments that will let you experience the full power of GrihaBandhu's project management, AI planning, and material procurement tools with rich, simulated data.
        </p>

        <div className="mt-8 border-y border-[#E7E3E7] py-5">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8C858D]">
            Have questions?
          </p>
          <div className="group flex min-w-0 items-end gap-3">
            <a
              href={`mailto:${ADMIN_EMAIL}`}
              className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
            >
              <span className="block text-[11px] text-[#8D878E]">Email</span>
              <span className="mt-1 block truncate text-[13px] font-medium text-[#2A252C] sm:text-sm">
                {ADMIN_EMAIL}
              </span>
            </a>
            <button
              type="button"
              onClick={copyEmail}
              aria-label="Copy email address"
              className="grid size-8 shrink-0 place-items-center rounded-[8px] text-[#A19BA2] transition-[color,background-color] duration-200 hover:bg-[#F2F0F2] hover:text-[#514A53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
            >
              {copied ? (
                <Check className="size-3.5 text-[#28815A]" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
            </button>
            <span className="sr-only" aria-live="polite">{copied ? "Email copied" : ""}</span>
          </div>
        </div>

        <p className="mt-6 max-w-[490px] text-[12px] leading-5 text-[#777179] sm:text-[13px]">
          We will notify you automatically once the interactive demo environments are rolled out.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setNotified(true)}
            disabled={notified}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-[13px] border border-[#D8D3D9] bg-white px-5 text-[13px] font-medium text-[#2D2830] shadow-[0_1px_2px_rgba(20,14,22,0.04)] transition-[border-color,background-color,box-shadow,transform] duration-200 hover:scale-[1.01] hover:border-[#C7C1C8] hover:bg-[#FAF9FA] hover:shadow-[0_4px_10px_rgba(20,14,22,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15 disabled:cursor-default disabled:opacity-60"
          >
            {notified ? (
              <Check className="size-4 text-[#28815A]" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Bell className="size-4" strokeWidth={1.8} aria-hidden="true" />
            )}
            {notified ? "You're on the list" : "Notify Me"}
          </button>
          <Link
            href="/dashboard"
            style={{ color: "#ffffff" }}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-[13px] border border-[#3A1B4E] bg-[#2B123C] px-5 text-[13px] font-medium !text-white shadow-[0_2px_5px_rgba(43,18,60,0.16)] transition-[background-color,box-shadow,transform] duration-200 hover:scale-[1.01] hover:bg-[#3A1B4E] hover:shadow-[0_5px_12px_rgba(43,18,60,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/25"
          >
            <ArrowLeft className="size-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>

        <p className="mt-8 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-[#AAA4AB]">
          Secure <span className="mx-1.5">•</span> Reliable <span className="mx-1.5">•</span> Built for Construction
        </p>
      </div>
    </section>
  );
}

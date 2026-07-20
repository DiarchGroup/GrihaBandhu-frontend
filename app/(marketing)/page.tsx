"use client";
import { useRef } from "react";
import { Check, Star, Camera, Lock, Sparkles, ArrowRight, ArrowLeft, CheckCircle, Eye, Truck } from "lucide-react";
import Link from "next/link";
import Franchise from "./franchise/page";
import ContactPage from "./contact/page";

export default function MarketingPage() {
  const testimonialsRef = useRef<HTMLDivElement>(null);

  const scrollTestimonials = (direction: "left" | "right") => {
    const el = testimonialsRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild?.clientWidth ?? 300;
    el.scrollBy({ left: direction === "left" ? -(cardWidth + 20) : cardWidth + 20, behavior: "smooth" });
  };

  return (
    <main className="bg-[#ffffff] text-[#111111] overflow-x-hidden pt-[72px] sm:pt-[96px] font-satoshi">
      {/* HERO SECTION */}
      <section id="hero" className="w-full bg-[#ffffff] relative pt-2 pb-8 md:pt-16 md:pb-28 lg:pt-20 lg:pb-20 min-h-[640px] flex items-center" style={{ background: "radial-gradient(circle at 30% 30%, #ffffff 0%, #fafafa 100%)" }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16 items-center">

          <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left relative z-10 animate-fadeIn">

            {/* Positioning eyebrow — SEO keyword */}
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F3C516]/40 bg-[#F3C516]/10 px-3.5 py-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#0B3B25] mb-4">
              India's First Live Construction Ecosystem
            </span>

            {/* Heading */}
            <h1
              className="
      font-satoshi
      font-black
      uppercase
      tracking-[-0.04em]
      leading-[1.05]

      text-[30px]
      xs:text-[36px]
      sm:text-[48px]
      md:text-[58px]
      lg:text-[64px]
      xl:text-[72px]

      text-[#0B3B25]
    "
            >
              BUILD YOUR HOME
              <br />
              <span className="block mt-2 text-[#F3C516]">
                WITHOUT THE CHAOS
              </span>
            </h1>

            {/* Description */}
            <p
              className="
      mt-4
      sm:mt-6
      max-w-xl

      text-sm
      sm:text-base
      md:text-lg

      leading-6
      sm:leading-7
      text-[#555555]
    "
            >
              Design, manage and monitor your construction project with
              AI-powered planning, secure milestone payments, and live site
              updates—all from one intelligent platform.
            </p>

            {/* CTA */}
            <div className="mt-8 sm:mt-10 flex w-full justify-center lg:justify-start">
              <Link
                href="/dashboard"
                className="
        group

        flex
        items-center
        justify-between

        w-full
        sm:w-auto
        min-w-[220px]
        sm:min-w-[240px]

        h-12
        sm:h-14
        md:h-16

        pl-5
        pr-5
        sm:pl-7
        sm:pr-7
        md:pl-8
        md:pr-4

        rounded-full

        bg-[#0B3B25]
        hover:bg-[#0d472c]

        border
        border-[#0B3B25]

        text-white

        text-sm
        sm:text-base

        font-bold
        uppercase
        tracking-wide

        transition-all
        duration-300

        hover:-translate-y-1
        hover:shadow-2xl
      "
              >
                <span className="text-white whitespace-nowrap">Explore Dashboard</span>

                <span
                  className="
          ml-3
          md:ml-6

          flex
          h-8
          w-8
          sm:h-10
          sm:w-10
          shrink-0
          items-center
          justify-center

          rounded-full

          bg-white/10

          group-hover:bg-white
          group-hover:text-[#0B3B25]

          transition-all
          duration-300
        "
                >
                  <ArrowRight className="h-4 w-4 text-white group-hover:text-[#0B3B25] group-hover:translate-x-1 transition-transform duration-300" />
                </span>
              </Link>
            </div>

            {/* Features */}
            <div
              className="
      mt-12

      w-fit
      mx-auto
      lg:mx-0
      lg:w-full
      max-w-xl

      border-t
      border-[#ECECEC]

      pt-8

      grid

      grid-cols-1
      sm:grid-cols-2

      gap-y-5
      gap-x-8
    "
            >
              {[
                {
                  icon: Sparkles,
                  text: "AI-Powered Planning",
                },
                {
                  icon: Lock,
                  text: "Secure Payments",
                },
                {
                  icon: Eye,
                  text: "Live Site Monitoring",
                },
                {
                  icon: CheckCircle,
                  text: "Verified Contractors",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.text}
                    className="
            flex
            items-center
            gap-3

            justify-start
          "
                  >
                    <span
                      className="
              flex
              h-6
              w-6
              items-center
              justify-center

              rounded-full

              bg-[#E9F7F0]

              text-[#0B3B25]

              shrink-0
            "
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>

                    <Icon className="h-4 w-4 text-[#0B3B25] shrink-0" />

                    <span
                      className="
              text-sm
              md:text-[15px]

              font-medium

              text-[#5F6368]
            "
                    >
                      {item.text}
                    </span>
                  </div>
                );
              })}
            </div>

          </div>

          <div className="lg:col-span-6 relative w-full z-10 flex flex-col items-center justify-center">
            <div className="lg:hidden relative w-full h-[320px] sm:h-[440px] overflow-hidden rounded-[24px] border border-[#EAEAEA] shadow-lg bg-[#FFFFFF] mt-8">
              <img
                src="/images/villa_render.png"
                alt="Modern luxury villa render"
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            </div>
          </div>

        </div>

        <div className="absolute right-0 top-[-96px] bottom-0 w-1/2 hidden lg:block z-0 overflow-hidden select-none pointer-events-none animate-fadeIn">
          <img
            src="/images/villa_render.png"
            alt="Modern luxury villa background"
            className="w-full h-full object-cover select-none pointer-events-none"
          />
          <div className="absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-white via-white/50 to-transparent pointer-events-none" />
        </div>
      </section>
      {/* FEATURES GRID */}
      <section id="features" className="w-full relative z-10 bg-[#F8F8F6] pt-10 pb-10 md:pt-36 md:pb-36 lg:pt-44 lg:pb-44 overflow-hidden">
        {/* Faded background typography behind the header */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 font-satoshi font-black text-[180px] md:text-[240px] text-[#0B3B25]/[0.03] tracking-normal select-none pointer-events-none uppercase leading-none z-0 text-center w-full hidden sm:block">
          SYSTEM
        </div>

        {/* Blueprint grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ECECEC_1px,transparent_1px),linear-gradient(to_bottom,#ECECEC_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.03] pointer-events-none z-0" />

        {/* Radial light gradients */}
        <div className="absolute top-1/3 right-[5%] w-[450px] h-[450px] rounded-full bg-[#111111]/[0.01] blur-[150px] pointer-events-none z-0" />
        <div className="absolute bottom-10 left-[5%] w-[450px] h-[450px] rounded-full bg-[#111111]/[0.01] blur-[150px] pointer-events-none z-0" />

        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 relative z-10">

          <div className="flex flex-col items-center text-center max-w-4xl mx-auto mb-10 sm:mb-24">
            <h2 className="font-satoshi font-black text-[32px] xs:text-[38px] sm:text-5xl md:text-[80px] tracking-[-0.04em] text-[#0B3B25] leading-[0.95] mt-4 sm:mt-10 mb-3 sm:mb-6 uppercase select-none">
              ENGINEERED FOR<br />COMPLETE <span className="relative inline-block">CONTROL
                <span className="absolute -bottom-1 left-0 w-full h-[6px] bg-[#F3C516] rounded-full -z-10" />
              </span>
            </h2>
            <div className="w-16 h-[2px] bg-[#F3C516] rounded-full mx-auto my-2" />
            <p className="text-sm sm:text-base md:text-lg text-[#555555] max-w-[650px] leading-relaxed mx-auto font-normal mt-3 sm:mt-4">
              Skip contractor phone-tag. Run your entire house build like a modern technology operation with complete financial and engineering telemetry.
            </p>
          </div>

          {/* 12-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">

            {/* CARD 1: AI DESIGN STUDIO (FEATURED CARD - 7 COLS) */}
            <div className="lg:col-span-7 bg-white border border-[#ECECEC] p-5 sm:p-8 lg:p-10 rounded-[24px] sm:rounded-[32px] shadow-[0_15px_45px_rgba(0,0,0,0.015)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.015] hover:border-[#0B3B25]/30 hover:shadow-[0_25px_50px_rgba(11,59,37,0.08)] relative group overflow-hidden">
              <div>
                <div className="flex items-center justify-between gap-3 mb-5 sm:mb-8 flex-wrap">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full bg-[#0B3B25]/8 border border-[#0B3B25]/15 text-[#0B3B25] transition-colors duration-300 group-hover:bg-[#0B3B25] group-hover:text-[#F3C516]">
                      <Sparkles className="size-4 sm:size-5 transition-transform duration-300 group-hover:rotate-12" />
                    </span>
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#757575] block">Studio Suite</span>
                      <h3 className="font-satoshi font-bold text-base sm:text-xl text-[#0B3B25] uppercase tracking-wide">AI Design Studio</h3>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0B3B25] text-white text-[9px] font-bold rounded-full uppercase tracking-wider shrink-0">
                    <span className="size-1 bg-[#F3C516] rounded-full animate-ping" />
                    AI Powered
                  </span>
                </div>

                <p className="text-[13px] sm:text-sm text-[#757575] leading-relaxed mb-5 sm:mb-6 font-medium">
                  Tailor room requirements, dimensional specifications, and local Vastu parameters. Our studio renders certified layouts and structural designs instantly.
                </p>

                <ul className="grid grid-cols-1 xs:grid-cols-2 gap-2.5 sm:gap-3 text-xs text-[#4B4B4B] font-bold">
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Instant Floor Plans
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Vastu-Oriented Layouts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Certified BOQ Estimations
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Local Contractor Matches
                  </li>
                </ul>
              </div>

              {/* Graphic Asset area */}
              <div className="relative mt-6 sm:mt-8 h-48 sm:h-64 w-full rounded-xl sm:rounded-2xl overflow-hidden border border-[#ECECEC] bg-neutral-50 shrink-0">
                <img
                  src="/images/floor_plan_3d.png"
                  alt="AI Design Studio"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/30 via-transparent to-transparent" />

                {/* Floating metrics glass overlays */}
                <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 right-3 sm:right-4 flex justify-between gap-2 sm:gap-3">
                  <div className="backdrop-blur-md bg-white/75 border border-white/20 rounded-xl p-2.5 sm:p-3 shadow-sm flex flex-col justify-center flex-1">
                    <span className="text-sm sm:text-[18px] font-black text-[#0B3B25] leading-none">12 SEC</span>
                    <span className="text-[9px] text-[#757575] font-bold uppercase tracking-wider mt-1">Plan Generation</span>
                  </div>
                  <div className="backdrop-blur-md bg-white/75 border border-white/20 rounded-xl p-2.5 sm:p-3 shadow-sm flex flex-col justify-center flex-1">
                    <span className="text-sm sm:text-[18px] font-black text-[#0B3B25] leading-none">98%</span>
                    <span className="text-[9px] text-[#757575] font-bold uppercase tracking-wider mt-1">Vastu Accuracy</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 sm:mt-8 flex justify-between items-center">
                <Link href="/designs" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3B25] uppercase tracking-wider group/cta relative pb-0.5">
                  <span>Explore AI designs</span>
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/cta:translate-x-1" />
                  <span className="absolute bottom-0 left-0 w-0 h-px bg-[#0B3B25] transition-all duration-300 group-hover/cta:w-full" />
                </Link>
              </div>
            </div>

            {/* CARD 2: LIVE SITE MONITORING (5 COLS) */}
            <div className="lg:col-span-5 bg-white border border-[#ECECEC] p-5 sm:p-8 lg:p-10 rounded-[24px] sm:rounded-[32px] shadow-[0_15px_45px_rgba(0,0,0,0.015)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.015] hover:border-[#0B3B25]/30 hover:shadow-[0_25px_50px_rgba(11,59,37,0.08)] relative group overflow-hidden">
              <div>
                <div className="flex items-center gap-2.5 sm:gap-3 mb-5 sm:mb-8">
                  <span className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full bg-[#0B3B25]/8 border border-[#0B3B25]/15 text-[#0B3B25] transition-colors duration-300 group-hover:bg-[#0B3B25] group-hover:text-[#F3C516]">
                    <Camera className="size-4 sm:size-5 transition-transform duration-300 group-hover:rotate-12" />
                  </span>
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#757575] block">Telemetry Site</span>
                    <h3 className="font-satoshi font-bold text-base sm:text-xl text-[#0B3B25] uppercase tracking-wide">Live Site Monitoring</h3>
                  </div>
                </div>

                <p className="text-[13px] sm:text-sm text-[#757575] leading-relaxed mb-5 sm:mb-6 font-medium">
                  Verify raw material testing, structural steel checks, and concrete mixes. Stay connected to your construction site through dual-camera feeds and daily progress reports.
                </p>

                <ul className="space-y-2 text-xs text-[#4B4B4B] font-bold">
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Real-time AI Camera Feeds
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Automated Daily Site Logs
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Engineer Physical Inspections
                  </li>
                </ul>
              </div>

              {/* Graphic area */}
              <div className="relative mt-6 sm:mt-8 h-40 sm:h-48 w-full rounded-xl sm:rounded-2xl overflow-hidden border border-[#ECECEC] bg-neutral-50 shrink-0">
                <img
                  src="/images/construction_site.png"
                  alt="Live Site Monitoring"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/30 via-transparent to-transparent" />

                {/* Floating status metric */}
                <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4">
                  <div className="backdrop-blur-md bg-white/75 border border-white/20 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-sm flex items-center gap-2">
                    <span className="size-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[9px] text-[#111111] font-bold uppercase tracking-widest">24/7 ACTIVE CAM</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 sm:mt-8 flex justify-between items-center">
                <Link href="/live-monitor" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3B25] uppercase tracking-wider group/cta relative pb-0.5">
                  <span>Verify raw feeds</span>
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/cta:translate-x-1" />
                  <span className="absolute bottom-0 left-0 w-0 h-px bg-[#0B3B25] transition-all duration-300 group-hover/cta:w-full" />
                </Link>
              </div>
            </div>

            {/* CARD 3: SECURE ESCROW (6 COLS) */}
            <div className="lg:col-span-6 bg-white border border-[#ECECEC] p-5 sm:p-8 lg:p-10 rounded-[24px] sm:rounded-[32px] shadow-[0_15px_45px_rgba(0,0,0,0.015)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.015] hover:border-[#0B3B25]/30 hover:shadow-[0_25px_50px_rgba(11,59,37,0.08)] relative group overflow-hidden">
              <div>
                <div className="flex items-center gap-2.5 sm:gap-3 mb-5 sm:mb-8">
                  <span className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full bg-[#0B3B25]/8 border border-[#0B3B25]/15 text-[#0B3B25] transition-colors duration-300 group-hover:bg-[#0B3B25] group-hover:text-[#F3C516]">
                    <Lock className="size-4 sm:size-5 transition-transform duration-300 group-hover:rotate-12" />
                  </span>
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#757575] block">Capital Protection</span>
                    <h3 className="font-satoshi font-bold text-base sm:text-xl text-[#0B3B25] uppercase tracking-wide">Secure Escrow</h3>
                  </div>
                </div>

                <p className="text-[13px] sm:text-sm text-[#757575] leading-relaxed mb-5 sm:mb-6 font-medium">
                  Release funds to builders only when quality checks pass and work milestones are verified. Lock structural markups to keep your build secure.
                </p>

                <ul className="space-y-2 text-xs text-[#4B4B4B] font-bold">
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Milestone-Linked Escrow releases
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Locked Rate Escalation guarantees
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Verified material cost disbursements
                  </li>
                </ul>
              </div>

              {/* Graphic area */}
              <div className="relative mt-6 sm:mt-8 h-40 sm:h-48 w-full rounded-xl sm:rounded-2xl overflow-hidden border border-[#ECECEC] bg-neutral-50 shrink-0">
                <img
                  src="/images/floor_plan.png"
                  alt="Secure Escrow"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/30 via-transparent to-transparent" />

                {/* Floating metric */}
                <div className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4">
                  <div className="backdrop-blur-md bg-white/75 border border-white/20 rounded-xl p-2.5 sm:p-3 shadow-sm flex flex-col justify-center">
                    <span className="text-sm sm:text-[16px] font-black text-[#0B3B25] leading-none">₹0</span>
                    <span className="text-[9px] text-[#757575] font-bold uppercase tracking-wider mt-1">Hidden Markups</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 sm:mt-8 flex justify-between items-center">
                <Link href="/payments" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3B25] uppercase tracking-wider group/cta relative pb-0.5">
                  <span>How payments work</span>
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/cta:translate-x-1" />
                  <span className="absolute bottom-0 left-0 w-0 h-px bg-[#0B3B25] transition-all duration-300 group-hover/cta:w-full" />
                </Link>
              </div>
            </div>

            {/* CARD 4: SMART MATERIAL LOGISTICS (6 COLS) */}
            <div className="lg:col-span-6 bg-white border border-[#ECECEC] p-5 sm:p-8 lg:p-10 rounded-[24px] sm:rounded-[32px] shadow-[0_15px_45px_rgba(0,0,0,0.015)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.015] hover:border-[#0B3B25]/30 hover:shadow-[0_25px_50px_rgba(11,59,37,0.08)] relative group overflow-hidden">
              <div>
                <div className="flex items-center gap-2.5 sm:gap-3 mb-5 sm:mb-8">
                  <span className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full bg-[#0B3B25]/8 border border-[#0B3B25]/15 text-[#0B3B25] transition-colors duration-300 group-hover:bg-[#0B3B25] group-hover:text-[#F3C516]">
                    <Truck className="size-4 sm:size-5 transition-transform duration-300 group-hover:rotate-12" />
                  </span>
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#757575] block">Supply Logistics</span>
                    <h3 className="font-satoshi font-bold text-base sm:text-xl text-[#0B3B25] uppercase tracking-wide">Smart Materials</h3>
                  </div>
                </div>

                <p className="text-[13px] sm:text-sm text-[#757575] leading-relaxed mb-5 sm:mb-6 font-medium">
                  Order steel and cement direct from verified manufacturers. Skip dealer middleman markups and verify testing certifications before dispatch.
                </p>

                <ul className="space-y-2 text-xs text-[#4B4B4B] font-bold">
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Factory-Direct manufacturer rates
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Standard laboratory quality testing
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 text-[#0B3B25] shrink-0" />
                    Real-time dispatch tracking logistics
                  </li>
                </ul>
              </div>

              {/* Graphic area: Materials grid */}
              <div className="relative mt-6 sm:mt-8 h-auto sm:h-48 w-full rounded-xl sm:rounded-2xl overflow-hidden border border-[#ECECEC] bg-neutral-50 p-3 sm:p-4 shrink-0 flex items-center justify-center">
                <div className="grid grid-cols-2 xs:grid-cols-4 gap-2.5 sm:gap-3 w-full h-full text-center">
                  {[
                    { n: "Steel", img: "/images/steel_rebar.png" },
                    { n: "Cement", img: "/images/cement_bag.png" },
                    { n: "AAC Blocks", img: "/images/concrete_block.png" },
                    { n: "Sand", img: "/images/river_sand.png" }
                  ].map((item) => (
                    <div key={item.n} className="bg-white border border-[#ECECEC] rounded-xl p-2 flex flex-col items-center justify-center group-hover:scale-[1.02] transition-transform duration-350 shadow-sm">
                      <img src={item.img} alt={item.n} className="h-10 sm:h-12 object-contain grayscale opacity-80" />
                      <span className="text-[9px] font-bold text-[#757575] mt-1.5 uppercase tracking-wider text-center">{item.n}</span>
                    </div>
                  ))}
                </div>

                {/* Floating status */}
                <div className="absolute bottom-2 right-2">
                  <div className="backdrop-blur-md bg-white/70 border border-[#ECECEC] rounded-xl px-2.5 py-1 shadow-sm flex items-center gap-1.5">
                    <span className="text-[8px] text-[#111111] font-bold uppercase tracking-widest">3D VERIFIED SUPPLY</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 sm:mt-8 flex justify-between items-center">
                <Link href="/materials" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3B25] uppercase tracking-wider group/cta relative pb-0.5">
                  <span>Browse materials</span>
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/cta:translate-x-1" />
                  <span className="absolute bottom-0 left-0 w-0 h-px bg-[#0B3B25] transition-all duration-300 group-hover/cta:w-full" />
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>
      {/* FRANCHISE SECTION */}
      <Franchise />
      {/* TESTIMONIALS SECTION */}
      <section id="testimonials" className="bg-[#F8F8F6] pt-8 pb-10 md:pt-40 md:pb-36 lg:pt-52 lg:pb-44 border-b border-[#ECECEC] relative overflow-hidden">
        <div className="hidden md:block absolute top-12 left-1/2 -translate-x-1/2 font-satoshi font-black text-[180px] md:text-[260px] text-[#111111]/[0.04] tracking-normal select-none pointer-events-none uppercase leading-none z-0">
          REVIEWS
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ECECEC_1px,transparent_1px),linear-gradient(to_bottom,#ECECEC_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.03] pointer-events-none z-0" />
        <div className="absolute top-[40%] left-[20%] w-96 h-96 rounded-full bg-[#111111]/[0.01] blur-[120px] pointer-events-none z-0" />
        <div className="absolute bottom-[20%] right-[20%] w-96 h-96 rounded-full bg-[#111111]/[0.01] blur-[120px] pointer-events-none z-0" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center max-w-4xl mx-auto mb-10 sm:mb-28">
            <h2 className="font-satoshi font-black text-[28px] xs:text-[32px] sm:text-6xl md:text-[80px] leading-[1.05] sm:leading-[0.95] text-[#0B3B25] uppercase tracking-[-0.03em] sm:tracking-[-0.04em] select-none max-w-3xl mx-auto">
              REAL REVIEWS FROM REAL HOMES
            </h2>
            <div className="w-16 h-[2px] bg-[#111111] rounded-full mx-auto mt-3 mb-2 sm:mt-6 sm:mb-4" />
            <p className="text-sm sm:text-base text-[#757575] font-semibold max-w-md mx-auto">
              Read how homeowners took control of their construction budgets.
            </p>
          </div>

          <div
            ref={testimonialsRef}
            className="flex lg:grid lg:grid-cols-3 overflow-x-auto lg:overflow-x-visible snap-x snap-mandatory gap-5 sm:gap-12 pt-4 pb-10 sm:pb-16 scrollbar-none"
          >
            <div className="w-[270px] xs:w-[310px] sm:w-[380px] lg:w-auto shrink-0 snap-center bg-white border border-[#ECECEC] p-6 sm:p-10 lg:p-12 rounded-[22px] sm:rounded-[28px] shadow-[0_15px_45px_rgba(0,0,0,0.015)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] lg:translate-y-4 hover:lg:translate-y-1.5 hover:border-[#111111]/30 hover:shadow-[0_25px_50px_rgba(0,0,0,0.04)] relative group">
              <span className="absolute top-4 left-6 font-serif text-[90px] sm:text-[120px] leading-none text-[#111111]/10 select-none pointer-events-none transition-opacity duration-300 group-hover:opacity-20">"</span>
              <div>
                <p className="font-satoshi font-medium italic text-sm sm:text-lg leading-relaxed text-[#111111] max-w-[85%] relative z-10">
                  "I was building my parents' house from Dubai. The live monitor feed gave me complete peace of mind. I could see the concrete pours in real-time."
                </p>
                <div className="flex flex-col gap-1 items-start mt-6 sm:mt-8 relative z-10">
                  <div className="flex gap-0.5 text-[#111111]">
                    {[...Array(5)].map((_, i) => (<Star key={i} className="size-3.5 fill-current drop-shadow-[0_0_6px_rgba(214,163,74,0.3)] transition-transform duration-300 group-hover:scale-110" />))}
                  </div>
                  <span className="text-[10px] text-[#757575] font-bold uppercase tracking-wider mt-0.5">Verified Homeowner</span>
                </div>
              </div>
              <div className="flex flex-col items-center text-center mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-[#ECECEC] w-full relative z-10">
                <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80" alt="Amit Sharma" className="size-14 sm:size-16 rounded-full border-2 border-white shadow-sm object-cover filter grayscale mb-3 transition-transform duration-300 group-hover:scale-[1.05]" />
                <h5 className="font-satoshi font-bold text-sm text-[#111111]">AMIT SHARMA</h5>
                <p className="text-xs text-[#757575] mt-0.5 font-medium">Dubai Expat / Patna Builder</p>
                <span className="text-[9px] font-bold text-[#111111] uppercase tracking-wider mt-1">Patna, Bihar</span>
              </div>
            </div>

            <div className="w-[270px] xs:w-[310px] sm:w-[380px] lg:w-auto shrink-0 snap-center bg-[#F3C516] border border-[#E0E0E0] p-6 sm:p-10 lg:p-12 rounded-[22px] sm:rounded-[28px] shadow-[0_25px_60px_rgba(214,163,74,0.08)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.03] lg:-translate-y-4 hover:lg:-translate-y-6.5 hover:shadow-[0_30px_70px_rgba(214,163,74,0.15)] relative lg:scale-[1.05] z-10 group">
              <span className="absolute top-4 left-6 font-serif text-[90px] sm:text-[120px] leading-none text-[#111111]/10 select-none pointer-events-none transition-opacity duration-300 group-hover:opacity-20">"</span>
              <div>
                <p className="font-satoshi font-medium italic text-sm sm:text-lg leading-relaxed text-[#0B3B25] max-w-[85%] relative z-10">
                  "No contractor lies, and zero kickback markups. The escrow release system aligns builder incentives perfectly. Easily the best con-tech service out there."
                </p>
                <div className="flex flex-col gap-1 items-start mt-6 sm:mt-8 relative z-10">
                  <div className="flex gap-0.5 text-[#0B3B25]">
                    {[...Array(5)].map((_, i) => (<Star key={i} className="size-3.5 fill-current drop-shadow-[0_0_8px_rgba(214,163,74,0.5)] transition-transform duration-300 group-hover:scale-110" />))}
                  </div>
                  <span className="text-[10px] text-[#0B3B25]/60 font-bold uppercase tracking-wider mt-0.5">Verified Homeowner</span>
                </div>
              </div>
              <div className="flex flex-col items-center text-center mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-[#0B3B25]/15 w-full relative z-10">
                <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80" alt="Neha Singh" className="size-14 sm:size-16 rounded-full border-2 border-white/10 shadow-sm object-cover filter grayscale mb-3 transition-transform duration-300 group-hover:scale-[1.05]" />
                <h5 className="font-satoshi font-bold text-sm text-[#0B3B25]">NEHA SINGH</h5>
                <p className="text-xs text-[#0B3B25]/70 mt-0.5 font-medium">Bespoke Residential Villa</p>
                <span className="text-[9px] font-bold text-[#0B3B25] uppercase tracking-wider mt-1">Ranchi, Jharkhand</span>
              </div>
            </div>

            <div className="w-[270px] xs:w-[310px] sm:w-[380px] lg:w-auto shrink-0 snap-center bg-white border border-[#ECECEC] p-6 sm:p-10 lg:p-12 rounded-[22px] sm:rounded-[28px] shadow-[0_15px_45px_rgba(0,0,0,0.015)] flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] lg:translate-y-8 hover:lg:translate-y-6 hover:border-[#111111]/30 hover:shadow-[0_25px_50px_rgba(0,0,0,0.04)] relative group">
              <span className="absolute top-4 left-6 font-serif text-[90px] sm:text-[120px] leading-none text-[#111111]/10 select-none pointer-events-none transition-opacity duration-300 group-hover:opacity-20">"</span>
              <div>
                <p className="font-satoshi font-medium italic text-sm sm:text-lg leading-relaxed text-[#111111] max-w-[85%] relative z-10">
                  "The AI Planner saved us weeks of back-and-forth. The structural blueprints generated were certified by a town architect and completed on schedule."
                </p>
                <div className="flex flex-col gap-1 items-start mt-6 sm:mt-8 relative z-10">
                  <div className="flex gap-0.5 text-[#111111]">
                    {[...Array(5)].map((_, i) => (<Star key={i} className="size-3.5 fill-current drop-shadow-[0_0_6px_rgba(214,163,74,0.3)] transition-transform duration-300 group-hover:scale-110" />))}
                  </div>
                  <span className="text-[10px] text-[#757575] font-bold uppercase tracking-wider mt-0.5">Verified Homeowner</span>
                </div>
              </div>
              <div className="flex flex-col items-center text-center mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-[#ECECEC] w-full relative z-10">
                <img src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80" alt="Rajesh Verma" className="size-14 sm:size-16 rounded-full border-2 border-white shadow-sm object-cover filter grayscale mb-3 transition-transform duration-300 group-hover:scale-[1.05]" />
                <h5 className="font-satoshi font-bold text-sm text-[#111111]">RAJESH VERMA</h5>
                <p className="text-xs text-[#757575] mt-0.5 font-medium">Patna Villa Design Project</p>
                <span className="text-[9px] font-bold text-[#111111] uppercase tracking-wider mt-1">Patna, Bihar</span>
              </div>
            </div>
          </div>

          {/* Mobile slider arrows */}
          <div className="flex lg:hidden justify-center items-center gap-4 -mt-2">
            <button
              type="button"
              onClick={() => scrollTestimonials("left")}
              aria-label="Previous review"
              className="flex size-10 items-center justify-center rounded-full bg-white border border-[#ECECEC] text-[#0B3B25] shadow-sm active:scale-95 transition-transform"
            >
              <ArrowLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTestimonials("right")}
              aria-label="Next review"
              className="flex size-10 items-center justify-center rounded-full bg-[#0B3B25] text-white shadow-sm active:scale-95 transition-transform"
            >
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </section>
      {/* CONTACT SECTION */}
      <ContactPage />

    </main>
  );
}

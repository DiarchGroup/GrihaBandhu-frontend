"use client";

import Link from "next/link";
import { Check, ArrowRight, CheckCircle2, Crown } from "lucide-react";

const plans = [
  {
    num: "01",
    tag: "Planning Only",
    badge: "Fastest Setup",
    name: "AI Blueprint",
    price: "₹9,999",
    priceNote: "One-time payment",
    cta: "Get blueprint plan",
    featured: false,
    groups: [
      {
        title: "Included",
        items: ["AI 2D/3D Floor Plan Generator", "Vastu-Compliance Validation", "Material Estimate / BOQ Report"],
      },
      {
        title: "Project Tools",
        items: ["Contractor Selection Directory", "Interactive Material Calculator"],
      },
    ],
  },
  {
    num: "02",
    tag: "Monitored Build",
    badge: "Best ROI",
    name: "Construction OS",
    price: "1.5%",
    priceNote: "Of total project budget",
    cta: "Get started today",
    featured: true,
    groups: [
      {
        title: "Included",
        items: ["Escrow Milestone Protect System", "24/7 Live Site Camera Streaming", "Weekly Physical Engineering Audit"],
      },
      {
        title: "Project Tools",
        items: ["Rate Escalation Locking Guarantees", "Factory-Direct Material Discounts"],
      },
    ],
  },
  {
    num: "03",
    tag: "Full Studio",
    badge: "Enterprise Ready",
    name: "Turnkey Studio",
    price: "Custom",
    priceNote: "Based on site parameters",
    cta: "Request a quote",
    featured: false,
    groups: [
      {
        title: "Included",
        items: ["Premium Architecture Blueprinting", "Dedicated Site Project Manager", "Factory-Direct Supply Logistics"],
      },
      {
        title: "Project Tools",
        items: ["RERA & Town Authority Assurances", "Custom Interior Renders"],
      },
    ],
  },
];

const trust = ["No Hidden Charges", "Escrow Protected", "Transparent Billing"];

export default function PricingPage() {
  return (
    <div className="space-y-5 pb-8 animate-fadeIn font-sans text-[#111111]">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-7 shadow-sm">
    
        <h1 className="text-[22px] sm:text-[28px] lg:text-[32px] font-extrabold tracking-tight text-[#111111] leading-tight">
          Transparent Pricing. Built for Every Stage.
        </h1>
        <p className="mt-2 text-sm text-[#6B7280] leading-relaxed max-w-2xl">
          Choose the level of construction management that matches your project — from AI planning to end-to-end execution.
        </p>
      </div>

      {/* ── Pricing Grid ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 items-stretch">
        {plans.map((plan) => {
          const featured = plan.featured;
          return (
            <div
              key={plan.num}
              className={[
                "relative rounded-2xl border p-6 sm:p-7 shadow-sm flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md",
                featured
                  ? "bg-[#0B3B25] border-[#0B3B25] text-white"
                  : "bg-white border-[#E5E7EB] text-[#111111] hover:border-[#0B3B25]/30",
              ].join(" ")}
            >
              {featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 bg-[#22C55E] text-white text-[9px] font-bold uppercase tracking-wider rounded-lg shadow-sm">
                  <Crown className="size-3" />
                  Most Popular
                </span>
              )}

              <div>
                {/* Tag + badge */}
                <div className="flex justify-between items-center mb-5">
                  <span className={[
                    "text-[10px] font-bold uppercase tracking-widest",
                    featured ? "text-white/60" : "text-[#9CA3AF]",
                  ].join(" ")}>
                    {plan.tag}
                  </span>
                  <span className={[
                    "text-[9px] font-bold px-2 py-0.5 rounded-lg uppercase tracking-wider border",
                    featured ? "bg-white/10 border-white/20 text-white" : "bg-[#F3F4F6] border-[#E5E7EB] text-[#6B7280]",
                  ].join(" ")}>
                    {plan.badge}
                  </span>
                </div>

                {/* Name */}
                <h3 className={[
                  "text-lg font-extrabold tracking-tight mb-3",
                  featured ? "text-white" : "text-[#111111]",
                ].join(" ")}>
                  {plan.name}
                </h3>

                {/* Price */}
                <div className="mb-6">
                  <span className={[
                    "text-[44px] font-extrabold leading-none tracking-tight",
                    featured ? "text-white" : "text-[#111111]",
                  ].join(" ")}>
                    {plan.price}
                  </span>
                  <span className={[
                    "text-[11px] font-bold uppercase tracking-wider block mt-2",
                    featured ? "text-white/50" : "text-[#9CA3AF]",
                  ].join(" ")}>
                    {plan.priceNote}
                  </span>
                </div>

                <div className={["h-px w-full mb-6", featured ? "bg-white/15" : "bg-[#E5E7EB]"].join(" ")} />

                {/* Feature groups */}
                <div className="space-y-5">
                  {plan.groups.map((group) => (
                    <div key={group.title}>
                      <h5 className={[
                        "text-[9px] font-bold uppercase tracking-widest mb-2.5",
                        featured ? "text-white/40" : "text-[#9CA3AF]",
                      ].join(" ")}>
                        {group.title}
                      </h5>
                      <ul className={[
                        "space-y-2 text-[12px] font-semibold",
                        featured ? "text-white/85" : "text-[#4B4B4B]",
                      ].join(" ")}>
                        {group.items.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <Check className={["size-4 shrink-0", featured ? "text-[#22C55E]" : "text-[#0B3B25]"].join(" ")} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA */}
              <Link
                href="/contact"
                style={featured ? { color: "#0B3B25" } : { color: "#111111" }}
                className={[
                  "mt-8 h-11 w-full flex items-center justify-center gap-1.5 rounded-xl text-[12px] font-bold uppercase tracking-wider transition-colors duration-300 group/btn",
                  featured
                    ? "bg-white hover:bg-[#F0FDF4]"
                    : "bg-white border border-[#111111] hover:bg-[#F3F4F6]",
                ].join(" ")}
              >
                {plan.cta}
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/btn:translate-x-1" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* ── Trust Indicators ──────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-center items-center gap-5 sm:gap-12 text-center text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
          {trust.map((label) => (
            <div key={label} className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-[#0B3B25]" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

"use client";

import { Building2, ArrowRight, MapPin, Shield } from "lucide-react";
import Link from "next/link";
import FranchiseApplication from "@/features/project-workflows/franchise-application";

const franchiseSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://www.grihabandhu.com/franchise#webpage",
  name: "Construction Franchise & Strategic Partner Network | GrihaBandhu",
  description:
    "Submit a construction partnership enquiry for manual review. Commercial terms, eligibility and territory availability are confirmed separately.",
  publisher: {
    "@type": "Organization",
    name: "GrihaBandhu",
    url: "https://www.grihabandhu.com",
  },
};

const Franchise = () => {
  return (
    <main className="text-white overflow-hidden bg-[#0A0A0B] min-h-[calc(100vh-80px)] flex flex-col items-center justify-center relative font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(franchiseSchema) }}
      />

      {/* Decorative ambient glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#C9A24D]/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#C9A24D]/10 blur-[100px] rounded-full pointer-events-none" />

      {/* Blueprint grid overlay */}
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff04_1px,transparent_1px),linear-gradient(to_bottom,#ffffff04_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"
        style={{
          maskImage:
            "radial-gradient(circle at center, black 20%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(circle at center, black 20%, transparent 80%)",
        }}
      />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-6 py-12 flex flex-col items-center text-center animate-fadeIn">
        {/* Top Badge */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#C9A24D]/20 bg-[#C9A24D]/5 mb-8">
          <Shield className="size-4 text-[#C9A24D]" />
          <span className="text-[11px] font-bold tracking-[0.2em] text-[#C9A24D] uppercase">
            Partner Enquiries
          </span>
        </div>

        {/* Hero Typography */}
        <h1 className="font-[Canela,serif] text-[48px] sm:text-[72px] md:text-[84px] text-white leading-[1.1] mb-6">
          Franchise <br className="sm:hidden" />
          <span className="text-[#C9A24D] italic pr-2">Network</span>
        </h1>

        <p className="text-[16px] sm:text-[18px] text-white/50 font-medium max-w-xl leading-relaxed mb-12">
          Submit your details for a manual partnership review. Commercial terms,
          eligibility and territory availability are confirmed separately.
        </p>

        {/* Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl mb-12">
          <div className="flex flex-col items-center p-6 bg-[#121214]/60 backdrop-blur-md border border-white/5 rounded-2xl hover:border-[#C9A24D]/30 transition-colors">
            <Building2 className="size-6 text-[#C9A24D] mb-3" />
            <span className="text-[14px] font-semibold text-white/90">
              Areas of interest
            </span>
            <span className="text-[12px] font-medium text-white/40 mt-1">
              Share your city or preferred area
            </span>
          </div>
          <div className="flex flex-col items-center p-6 bg-[#121214]/60 backdrop-blur-md border border-white/5 rounded-2xl hover:border-[#C9A24D]/30 transition-colors">
            <MapPin className="size-6 text-[#C9A24D] mb-3" />
            <span className="text-[14px] font-semibold text-white/90">
              Application review
            </span>
            <span className="text-[12px] font-medium text-white/40 mt-1">
              No automatic approval
            </span>
          </div>
        </div>

        <div className="mb-10 w-full max-w-2xl">
          <FranchiseApplication />
        </div>

        <Link
          href="/"
          className="group flex items-center gap-2 px-8 py-4 bg-white hover:bg-gray-200 text-black text-[14px] font-bold rounded-full transition-all duration-300 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:scale-[1.02]"
          style={{ color: "#000000" }}
        >
          Return to Home
          <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-8 font-mono text-[10px] text-white/20 uppercase tracking-[0.3em] z-10">
        Grihabandhu // Expansion
      </div>
    </main>
  );
};

export default Franchise;

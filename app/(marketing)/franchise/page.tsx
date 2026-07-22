"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Check,
  Send,
  Shield,
  Landmark,
  MapPin,
  BadgeIndianRupee,
} from "lucide-react";
import { Select } from "@/components/ui/select";

const cities = [
  { name: "Patna", status: "live", label: "Taken" },
  { name: "Ranchi", status: "live", label: "Taken" },
  { name: "Dhanbad", status: "live", label: "Taken" },
  { name: "Lucknow", status: "new", label: "Activating" },
  { name: "Bhopal", status: "new", label: "Activating" },
  { name: "Varanasi", status: "open", label: "Available", desc: "Varanasi franchise: Market ₹18,000 Cr/yr · 0 organised competition · High PMAY demand · ₹50L+ revenue potential in Year 1" },
  { name: "Agra", status: "open", label: "Available", desc: "Agra franchise: Market ₹14,000 Cr/yr · Heritage + industrial belt · Yamuna corridor growth" },
  { name: "Raipur", status: "open", label: "Available", desc: "Raipur franchise: Market ₹12,000 Cr/yr · Mining belt urbanisation · Industrial worker housing demand" },
  { name: "Prayagraj", status: "open", label: "Available", desc: "Prayagraj franchise: Market ₹16,000 Cr/yr · Smart city · High government employee base" },
  { name: "Guwahati", status: "open", label: "Available", desc: "Guwahati franchise: Market ₹10,000 Cr/yr · Northeast hub · Zero organised competition" },
  { name: "Jodhpur", status: "open", label: "Available", desc: "Jodhpur franchise: Market ₹12,000 Cr/yr · Premium Rajasthan market · NRI and tourism-linked demand" },
  { name: "Bhubaneswar", status: "open", label: "Available", desc: "Bhubaneswar franchise: Market ₹14,000 Cr/yr · Smart city · IT hub growth" },
];

// Every city appears in the dropdown, with its availability shown in the label.
const franchiseCityOptions = cities.map((c) => ({
  value: c.name,
  label: `${c.name} — ${c.label}`,
}));

const Franchise = () => {
  const [toastText, setToastText] = useState<string | null>(null);
  const [franchiseData, setFranchiseData] = useState({ name: "", phone: "", city: "" });

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const franchiseMutation = useMutation({
    mutationFn: async (data: typeof franchiseData) => {
      // Backend contract (POST /api/v1/franchise/applications, proxied
      // same-origin via the Next.js rewrite): name/phone are required, city is
      // optional — omit it when blank.
      const payload: Record<string, string> = {
        name: data.name.trim(),
        phone: data.phone.trim(),
      };
      if (data.city.trim()) payload.city = data.city.trim();

      const res = await fetch("/api/v1/franchise/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to submit franchise");
      return res.json() as Promise<{ id: string }>;
    },
    onSuccess: ({ id }) => {
      showToast(`Application submitted! ID: ${id}. We'll contact you in 24 hours.`);
      setFranchiseData({ name: "", phone: "", city: "" });
    },
    onError: () => showToast("Could not submit application. Please try again."),
  });

  const handleFranchiseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!franchiseData.name || !franchiseData.phone || !franchiseData.city) {
      showToast("Please complete all franchise fields.");
      return;
    }
    franchiseMutation.mutate(franchiseData);
  };

  const handleCityClick = (city: typeof cities[0]) => {
    if (city.status === "live") {
      showToast(`${city.name} territory is already active.`);
    } else if (city.status === "new") {
      showToast(`${city.name} territory is activating.`);
    } else {
      showToast(city.desc || `${city.name} is available for franchise allocation.`);
    }
  };

  return (
    <main className="text-[#111111] overflow-x-hidden font-satoshi">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-20 sm:top-24 right-3 sm:right-5 left-3 sm:left-auto z-9999 flex sm:max-w-[320px] items-center gap-2.5 bg-[#0B3B25] text-white px-4 sm:px-5 py-3.5 sm:py-4 rounded-xl border border-[#F3C516]/30 shadow-2xl animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#F3C516] text-[#0B3B25] shrink-0">
            <Check className="size-4" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider">{toastText}</span>
        </div>
      )}

      {/* FRANCHISE SECTION */}
      <section id="franchise" className="bg-[#F7F7F5] py-14 sm:py-20 md:py-28 border-b border-[#ECECEC] relative overflow-hidden">
        {/* Faded watermark */}
        <div className="hidden md:block absolute -top-8 left-1/2 -translate-x-1/2 font-satoshi font-black text-[160px] md:text-[240px] text-[#0B3B25]/3 tracking-normal select-none pointer-events-none uppercase leading-none z-0">
          FRANCHISE
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 lg:px-20 relative z-10">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <h2 className="font-satoshi font-black text-[32px] xs:text-4xl sm:text-5xl md:text-6xl uppercase text-[#0B3B25] tracking-[-0.03em] leading-none sm:leading-[0.95] mt-3 sm:mt-5">
              PARTNER TIERS &amp; <span className="relative inline-block">EXPANSION
                <span className="absolute -bottom-1 left-0 w-full h-[6px] bg-[#F3C516] rounded-full -z-10" />
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#5F6368] mt-4 sm:mt-5 font-medium">
              Exclusive territory setups, proven logistics, and 70% partner revenue share.
            </p>
          </div>

          <div className="grid gap-5 sm:gap-8 lg:grid-cols-2 items-stretch">
            {/* Left side: Tiers & Benefits */}
            <div className="flex flex-col gap-5 sm:gap-6">
              {/* Investment details */}
              <div className="relative overflow-hidden bg-white border border-[#ECECEC] p-5 sm:p-7 rounded-2xl sm:rounded-3xl shadow-[0_15px_45px_rgba(0,0,0,0.03)]">
                <span className="absolute top-0 left-8 right-8 h-1 rounded-b-full bg-linear-to-r from-[#0B3B25] via-[#0B3B25] to-[#F3C516]" />
                <div className="mb-4 sm:mb-5 flex items-center gap-2.5 sm:gap-3">
                  <span className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-[#0B3B25]/8 text-[#0B3B25]">
                    <BadgeIndianRupee className="size-4" />
                  </span>
                  <h3 className="font-bold text-base sm:text-lg uppercase tracking-wider text-[#0B3B25] leading-none">
                    Investment Details
                  </h3>
                </div>
                <div className="space-y-1">
                  {[
                    [BadgeIndianRupee, "Franchise fee (one-time)", "₹25 Lakh + GST"],
                    [Shield, "Security deposit (refundable)", "₹15 Lakh"],
                    [Landmark, "Annual brand fee", "₹2 Lakh/year"],
                    [MapPin, "Territory exclusion", "50 km radius"],
                  ].map(([Icon, label, value]) => {
                    const IconComp = Icon as typeof MapPin;
                    return (
                      <div key={label as string} className="flex items-center justify-between gap-3 border-b border-[#F2F2F0] py-2.5 last:border-b-0 font-satoshi text-[11px] sm:text-xs font-semibold text-[#4B4B4B]">
                        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                          <span className="grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg bg-[#0B3B25]/5 text-[#0B3B25]">
                            <IconComp className="size-3.5" />
                          </span>
                          <span className="truncate">{label as string}</span>
                        </div>
                        <strong className="text-right font-bold text-[#0B3B25] shrink-0">{value as string}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tiers summary */}
              <div className="bg-white border border-[#ECECEC] p-5 sm:p-7 rounded-[20px] sm:rounded-[24px] shadow-[0_15px_45px_rgba(0,0,0,0.03)]">
                <h3 className="font-bold text-base sm:text-lg uppercase tracking-wider text-[#0B3B25] mb-4 sm:mb-5">
                  Franchise Tiers
                </h3>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="bg-[#FAFAF8] border border-[#ECECEC] p-2.5 sm:p-4 rounded-xl text-center">
                    <div className="font-bold text-[#0B3B25] text-xs sm:text-sm">Silver</div>
                    <div className="text-[8px] sm:text-[9px] text-[#757575] font-bold mt-1 sm:mt-1.5 uppercase tracking-wider">₹0-49L/mo</div>
                  </div>
                  <div className="bg-[#F3C516]/20 border border-[#F3C516]/50 p-2.5 sm:p-4 rounded-xl text-center">
                    <div className="font-bold text-[#0B3B25] text-xs sm:text-sm">Gold</div>
                    <div className="text-[8px] sm:text-[9px] text-[#8A6D12] font-bold mt-1 sm:mt-1.5 uppercase tracking-wider">₹50L-1.5Cr/mo</div>
                  </div>
                  <div className="bg-[#0B3B25]/8 border border-[#0B3B25]/15 p-2.5 sm:p-4 rounded-xl text-center">
                    <div className="font-bold text-[#0B3B25] text-xs sm:text-sm">Platinum</div>
                    <div className="text-[8px] sm:text-[9px] text-[#5F6368] font-bold mt-1 sm:mt-1.5 uppercase tracking-wider">₹1.5Cr+/mo</div>
                  </div>
                </div>
                <div className="mt-4 sm:mt-5 pt-4 border-t border-[#F2F2F0] flex items-center gap-2 text-[11px] font-semibold text-[#5F6368]">
                  <Check className="size-3.5 shrink-0 text-[#0B3B25]" />
                  70% partner revenue share across all tiers
                </div>
              </div>
            </div>

            {/* Right side: Opportunity Form */}
            <div className="relative overflow-hidden bg-white border border-[#ECECEC] border-t-[3px] border-t-[#F3C516] p-5 sm:p-7 md:p-8 rounded-[20px] sm:rounded-[24px] shadow-[0_15px_45px_rgba(0,0,0,0.03)] flex flex-col justify-between">
              <div className="relative">
                <div className="mb-5 sm:mb-6 pb-4 border-b border-[#F2F2F0] flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-[#0B3B25]/8 text-[#0B3B25]">
                      <Send className="size-4" />
                    </span>
                    <h3 className="font-bold text-base sm:text-lg uppercase tracking-wider text-[#0B3B25] leading-none">
                      Apply for Territory
                    </h3>
                  </div>
                  <span className="text-[9px] font-bold px-2.5 py-1 bg-[#F3C516]/20 border border-[#F3C516]/50 text-[#0B3B25] rounded-full uppercase tracking-wider shrink-0">
                    Phase 2 — 2027
                  </span>
                </div>

                <p className="text-[11px] text-[#9A9A9A] font-semibold mb-3 uppercase tracking-wider">Available territories</p>
                <div className="flex flex-wrap gap-1.5 mb-5 sm:mb-6">
                  {cities.slice(5, 12).map((city) => (
                    <button
                      key={city.name}
                      onClick={() => handleCityClick(city)}
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFAF8] border border-[#ECECEC] px-2.5 py-1 text-[9px] font-bold  tracking-wider text-[#5F6368] hover:bg-[#0B3B25] hover:text-white hover:border-[#0B3B25] transition-all cursor-pointer"
                    >
                      <span className="size-1 bg-[#0B3B25] rounded-full" />
                      {city.name}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleFranchiseSubmit} className="space-y-2.5 sm:space-y-4">
                  <div>
                    <label className="block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#0B3B25] font-bold mb-1 sm:mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      className="h-8 sm:h-11 w-full rounded-lg sm:rounded-xl border border-[#E0E0E0] bg-[#FAFAF8] px-2.5 sm:px-3.5 py-0 leading-8 sm:leading-[44px] text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-wider text-[#111111] outline-none transition-all focus:border-[#0B3B25] focus:bg-white focus:ring-2 focus:ring-[#0B3B25]/10 placeholder:text-[10px] sm:placeholder:text-xs placeholder:normal-case placeholder:text-[#B0B0B0] placeholder:tracking-normal"
                      placeholder="Full Name"
                      value={franchiseData.name}
                      onChange={(e) => setFranchiseData({ ...franchiseData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#0B3B25] font-bold mb-1 sm:mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      className="h-8 sm:h-11 w-full rounded-lg sm:rounded-xl border border-[#E0E0E0] bg-[#FAFAF8] px-2.5 sm:px-3.5 py-0 leading-8 sm:leading-[44px] text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-wider text-[#111111] outline-none transition-all focus:border-[#0B3B25] focus:bg-white focus:ring-2 focus:ring-[#0B3B25]/10 placeholder:text-[10px] sm:placeholder:text-xs placeholder:normal-case placeholder:text-[#B0B0B0] placeholder:tracking-normal"
                      placeholder="+91 98765 43210"
                      value={franchiseData.phone}
                      onChange={(e) => setFranchiseData({ ...franchiseData, phone: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#0B3B25] font-bold mb-1 sm:mb-1.5">
                      Preferred City
                    </label>
                    <Select
                      options={franchiseCityOptions}
                      value={franchiseData.city}
                      onChange={(v) => setFranchiseData({ ...franchiseData, city: v })}
                      placeholder="Select territory city"
                      aria-label="Preferred City"
                      buttonClassName="h-8 sm:h-11 rounded-lg sm:rounded-xl border-[#E0E0E0] bg-[#FAFAF8] px-2.5 sm:px-3.5 text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-wider text-[#111111] focus:border-[#0B3B25] focus:ring-[#0B3B25]/10"
                      optionClassName="text-[11px] sm:text-sm py-2 sm:py-2.5 uppercase tracking-wide"
                    />
                  </div>

                  <button
                    type="submit"
                    className="group w-full flex items-center justify-center gap-2 rounded-lg sm:rounded-xl bg-[#0B3B25] hover:bg-[#0d472c] text-white h-9 sm:h-12 text-[10px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer transition-all shadow-sm hover:shadow-lg disabled:opacity-60"
                    disabled={franchiseMutation.isPending}
                  >
                    <Send className="size-3.5 sm:size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                    {franchiseMutation.isPending ? "Submitting..." : "Submit Application"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Franchise;

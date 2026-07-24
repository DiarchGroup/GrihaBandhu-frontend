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
  const [selectedTier, setSelectedTier] = useState("Gold");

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
      setFranchiseData((current) => ({ ...current, city: city.name }));
      showToast(city.desc || `${city.name} is available for franchise allocation.`);
    }
  };

  const handlePhoneChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 10);
    const formatted = digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
    setFranchiseData((current) => ({ ...current, phone: formatted }));
  };

  return (
    <main className="text-[#111111] overflow-x-hidden font-satoshi">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div role="status" aria-live="polite" className="fixed top-20 sm:top-24 right-3 sm:right-5 left-3 sm:left-auto z-[9999] flex sm:max-w-[320px] items-center gap-2.5 bg-[#2B123C] text-white px-4 sm:px-5 py-3.5 sm:py-4 rounded-xl border border-[#C9A24D]/30 shadow-2xl animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#C9A24D] text-[#2B123C] shrink-0">
            <Check className="size-4" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider">{toastText}</span>
        </div>
      )}

      {/* FRANCHISE SECTION */}
      <section id="franchise" className="franchise-section scroll-mt-24 sm:scroll-mt-28 bg-[#F7F2E8] pt-20 pb-14 sm:pt-24 sm:pb-20 md:pt-28 md:pb-28 border-b border-[#E7DDCF] relative overflow-hidden">
        {/* Faded watermark */}
        <div className="hidden md:block absolute top-4 md:top-6 left-1/2 -translate-x-1/2 font-satoshi font-black text-[160px] md:text-[240px] text-[#2B123C]/[0.03] tracking-normal select-none pointer-events-none uppercase leading-none z-0">
          FRANCHISE
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 lg:px-20 relative z-10">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <h2 className="section-display-heading font-satoshi font-black text-[32px] xs:text-4xl sm:text-5xl md:text-6xl uppercase text-[#2B123C] tracking-[-0.03em] leading-[1] sm:leading-[0.95] mt-3 sm:mt-5">
              PARTNER TIERS &amp; <span className="relative inline-block">EXPANSION</span>
            </h2>
            <p className="section-heading-copy text-sm sm:text-base text-[#5F6368] mt-4 sm:mt-5 font-medium">
              Exclusive territory setups, proven logistics, and 70% partner revenue share.
            </p>
          </div>

          <div className="grid gap-5 sm:gap-8 lg:grid-cols-2 items-stretch">
            {/* Left side: Tiers & Benefits */}
            <div className="flex flex-col gap-5 sm:gap-6">
              {/* Investment details */}
              <div className="franchise-card franchise-card--investment relative overflow-hidden bg-white border border-[#E7DDCF] p-5 sm:p-7 rounded-[20px] sm:rounded-[24px]">
                <div className="franchise-card-heading mb-4 sm:mb-5 flex items-center gap-2.5 sm:gap-3">
                  <span className="franchise-card-icon grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-[#2B123C]/8 text-[#2B123C]">
                    <BadgeIndianRupee className="size-4" />
                  </span>
                  <h3 className="font-bold text-base sm:text-lg text-[#2B123C] leading-none">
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
                      <div key={label as string} className="investment-row flex items-center justify-between gap-3 border-b border-[#F2F2F0] py-3 last:border-b-0 font-satoshi text-[11px] sm:text-xs font-semibold text-[#4B4B4B]">
                        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                          <span className="investment-row-icon grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg bg-[#2B123C]/5 text-[#2B123C]">
                            <IconComp className="size-3.5" />
                          </span>
                          <span className="investment-label truncate">{label as string}</span>
                        </div>
                        <strong className="investment-value text-right font-bold text-[#2B123C] shrink-0">{value as string}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tiers summary */}
              <div className="franchise-card franchise-card--tiers bg-white border border-[#E7DDCF] p-5 sm:p-7 rounded-[20px] sm:rounded-[24px]">
                <h3 className="franchise-card-title font-bold text-base sm:text-lg text-[#2B123C] mb-4 sm:mb-5">
                  Franchise Tiers
                </h3>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {[
                    { name: "Silver", price: "₹0-49L/mo", tone: "silver" },
                    { name: "Gold", price: "₹50L-1.5Cr/mo", tone: "gold" },
                    { name: "Platinum", price: "₹1.5Cr+/mo", tone: "platinum" },
                  ].map((tier) => {
                    const isSelected = selectedTier === tier.name;
                    return (
                      <button
                        key={tier.name}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedTier(tier.name)}
                        className={`franchise-tier franchise-tier--${tier.tone} ${isSelected ? "is-selected" : ""}`}
                      >
                        {isSelected && (
                          <span className="franchise-tier-check" aria-hidden="true">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                        <span className="franchise-tier-name">{tier.name}</span>
                        <span className="franchise-tier-price">{tier.price}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="franchise-benefit mt-4 sm:mt-5 pt-4 border-t border-[#F2F2F0] flex items-center gap-2 text-[11px] font-semibold text-[#5F6368]">
                  <span className="franchise-benefit-icon" aria-hidden="true">
                    <Check className="size-3.5 shrink-0 text-[#2B123C]" />
                  </span>
                  <span><strong>70%</strong> partner revenue share across all tiers</span>
                </div>
              </div>
            </div>

            {/* Right side: Opportunity Form */}
            <div className="franchise-card franchise-card--application relative overflow-hidden bg-white border border-[#E7DDCF] p-5 sm:p-7 md:p-8 rounded-[20px] sm:rounded-[24px] flex flex-col justify-between">
              <div className="relative">
                <div className="franchise-card-heading mb-5 sm:mb-6 pb-4 border-b border-[#F2F2F0] flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="franchise-card-icon grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-[#2B123C]/8 text-[#2B123C]">
                      <Send className="size-4" />
                    </span>
                    <h3 className="font-bold text-base sm:text-lg text-[#2B123C] leading-none">
                      Apply for Territory
                    </h3>
                  </div>
                  <span className="text-[9px] font-bold px-2.5 py-1 bg-[#C9A24D]/20 border border-[#C9A24D]/50 text-[#2B123C] rounded-full uppercase tracking-wider shrink-0">
                    Phase 2 — 2027
                  </span>
                </div>

                <p className="territory-label text-[11px] text-[#9A9A9A] font-semibold mb-3 uppercase tracking-wider">Available territories</p>
                <div className="territory-list flex flex-wrap gap-1.5 mb-5 sm:mb-6">
                  {cities.slice(5, 12).map((city) => (
                    <button
                      key={city.name}
                      onClick={() => handleCityClick(city)}
                      type="button"
                      aria-pressed={franchiseData.city === city.name}
                      className={`territory-chip inline-flex items-center rounded-full bg-[#FFFCF6] border border-[#E7DDCF] px-2.5 py-1 text-[11px] sm:text-xs font-bold tracking-wide text-[#5F6368] transition-all cursor-pointer ${franchiseData.city === city.name ? "territory-chip--selected" : ""}`}
                    >
                      {city.name}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleFranchiseSubmit} className="space-y-2.5 sm:space-y-4">
                  <div>
                    <label htmlFor="franchise-name" className="block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#2B123C] font-bold mb-1 sm:mb-1.5">
                      Your Name
                    </label>
                    <input
                      id="franchise-name"
                      type="text"
                      autoComplete="name"
                      className="franchise-input h-11 sm:h-12 w-full rounded-xl sm:rounded-[14px] border border-[#DED1BF] bg-[#FFFCF6] px-3.5 py-0 text-xs sm:text-sm text-[#111111] outline-none transition-all placeholder:text-xs sm:placeholder:text-sm placeholder:text-[#A6AAA7]"
                      placeholder="Full name"
                      value={franchiseData.name}
                      onChange={(e) => setFranchiseData({ ...franchiseData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="franchise-phone" className="block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#2B123C] font-bold mb-1 sm:mb-1.5">
                      Phone Number
                    </label>
                    <div className="franchise-phone-field relative">
                      <span className="franchise-phone-prefix" aria-hidden="true">+91</span>
                      <input
                        id="franchise-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        className="franchise-input h-11 sm:h-12 w-full rounded-xl sm:rounded-[14px] border border-[#DED1BF] bg-[#FFFCF6] pl-14 pr-3.5 py-0 text-xs sm:text-sm text-[#111111] outline-none transition-all placeholder:text-xs sm:placeholder:text-sm placeholder:text-[#A6AAA7]"
                        placeholder="98765 43210"
                        value={franchiseData.phone}
                        onChange={(e) => handlePhoneChange(e.target.value)}
                        maxLength={11}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#2B123C] font-bold mb-1 sm:mb-1.5">
                      Preferred City
                    </label>
                    <Select
                      options={franchiseCityOptions}
                      value={franchiseData.city}
                      onChange={(v) => setFranchiseData({ ...franchiseData, city: v })}
                      placeholder="Select territory city"
                      aria-label="Preferred City"
                      buttonClassName="franchise-select h-11 sm:h-12 rounded-xl sm:rounded-[14px] border-[#DED1BF] bg-[#FFFCF6] px-3.5 text-xs sm:text-sm text-[#111111]"
                      optionClassName="text-[11px] sm:text-sm py-2 sm:py-2.5 uppercase tracking-wide"
                    />
                  </div>

                  <button
                    type="submit"
                    className="franchise-submit group w-full flex items-center justify-center gap-2 rounded-xl sm:rounded-[14px] bg-[#2B123C] text-white h-11 sm:h-[50px] text-[10px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer transition-all disabled:opacity-60"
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

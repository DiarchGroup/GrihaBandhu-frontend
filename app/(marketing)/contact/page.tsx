"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Mail, Phone, MapPin, MessageSquare, Send, Clock, ShieldCheck } from "lucide-react";
import { Select } from "@/components/ui/select";

const queryTypeOptions = [
  { value: "Start a new home project", label: "Start a new home project" },
  { value: "Ongoing project query", label: "Ongoing project query" },
  { value: "Franchise enquiry", label: "Franchise enquiry" },
  { value: "Home loan assistance", label: "Home loan assistance" },
  { value: "Other", label: "Other" },
];

const ContactPage = () => {
  const [toastText, setToastText] = useState<string | null>(null);
  const [contactData, setContactData] = useState({ name: "", phone: "", email: "", city: "", helpType: "Start a new home project", message: "" });

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const contactMutation = useMutation({
    mutationFn: async (data: typeof contactData) => {
      // Backend contract (POST /api/v1/contact, proxied same-origin via the
      // Next.js rewrite): name/phone/helpType are required; email/city/message
      // are optional, so omit them when blank — an empty string fails the
      // backend's email-format validation.
      const payload: Record<string, string> = {
        name: data.name.trim(),
        phone: data.phone.trim(),
        helpType: data.helpType,
      };
      if (data.email.trim()) payload.email = data.email.trim();
      if (data.city.trim()) payload.city = data.city.trim();
      if (data.message.trim()) payload.message = data.message.trim();

      const res = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to send message");
      return res.json() as Promise<{ id: string }>;
    },
    onSuccess: ({ id }) => {
      showToast(`Message sent! Reference ${id}. We'll respond within 4 hours.`);
      setContactData({ name: "", phone: "", email: "", city: "", helpType: "Start a new home project", message: "" });
    },
    onError: () => showToast("Could not send your message. Please try again."),
  });

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactData.name || !contactData.phone) {
      showToast("Please enter your name and mobile number.");
      return;
    }
    contactMutation.mutate(contactData);
  };

  const inputClass =
    "h-8 sm:h-11 w-full rounded-lg sm:rounded-xl border border-[#DED1BF] bg-[#FFFCF6] px-2.5 sm:px-3.5 py-0 leading-8 sm:leading-[44px] text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-wider text-[#111111] outline-none transition-all focus:border-[#2B123C] focus:bg-white focus:ring-2 focus:ring-[#2B123C]/10 placeholder:text-[10px] sm:placeholder:text-xs placeholder:normal-case placeholder:text-[#B0B0B0] placeholder:tracking-normal";
  const labelClass = "block text-[8px] sm:text-[9px] uppercase tracking-wider text-[#2B123C] font-bold mb-1 sm:mb-1.5";

  return (
    <main className="font-satoshi text-[#111111]">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-20 sm:top-24 right-3 sm:right-5 left-3 sm:left-auto z-[9999] flex sm:max-w-[320px] items-center gap-2.5 bg-[#2B123C] text-white px-4 sm:px-5 py-3.5 sm:py-4 rounded-xl border border-[#C9A24D]/30 shadow-2xl animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#C9A24D] text-[#2B123C] shrink-0">
            <Check className="size-4" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider">{toastText}</span>
        </div>
      )}

      <section id="contact" className="relative overflow-hidden bg-[#F7F2E8] py-10 sm:py-20 md:py-28 border-b border-[#E7DDCF]">
        {/* Faded watermark */}
        <div className="hidden md:block absolute -top-8 left-1/2 -translate-x-1/2 font-satoshi font-black text-[160px] md:text-[240px] text-[#2B123C]/[0.035] tracking-normal select-none pointer-events-none uppercase leading-none z-0">
          CONTACT
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 md:px-12 lg:px-20">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mt-0 sm:mt-3 mb-8 sm:mb-16">
            <h2 className="section-display-heading font-satoshi font-black text-[32px] xs:text-4xl sm:text-6xl md:text-7xl uppercase text-[#2B123C] tracking-[-0.03em] leading-[1] sm:leading-[0.95]">
              GET IN <span className="relative inline-block">TOUCH</span>
            </h2>
            <p className="section-heading-copy text-sm sm:text-base text-[#5F6368] mt-4 sm:mt-5 font-medium">
              Talk to our support team directly. We respond within 4 hours.
            </p>
          </div>

          <div className="grid gap-5 sm:gap-8 lg:grid-cols-[1.15fr_0.85fr] items-stretch">
            {/* Form */}
            <form
              onSubmit={handleContactSubmit}
              className="franchise-card rounded-[20px] sm:rounded-[24px] p-5 sm:p-7 lg:p-8 relative"
            >
              <div className="mb-5 sm:mb-7 flex items-center gap-2.5 sm:gap-3">
                <span className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-[#2B123C]/8 text-[#2B123C]">
                  <Send className="size-4" />
                </span>
                <div>
                  <h3 className="font-bold text-base sm:text-lg uppercase tracking-wider text-[#2B123C] leading-none">Send us a message</h3>
                  <p className="text-[11px] text-[#9A9A9A] font-semibold mt-1">We reply within 4 working hours</p>
                </div>
              </div>

              <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Your Name</label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="Full Name"
                    value={contactData.name}
                    onChange={(e) => setContactData({ ...contactData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Mobile Number</label>
                  <input
                    type="tel"
                    className={inputClass}
                    placeholder="+91 98765 43210"
                    value={contactData.phone}
                    onChange={(e) => setContactData({ ...contactData, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Email Address</label>
                  <input
                    type="email"
                    className={`${inputClass} !lowercase`}
                    placeholder="your@email.com"
                    value={contactData.email}
                    onChange={(e) => setContactData({ ...contactData, email: e.target.value.toLowerCase() })}
                  />
                </div>
                <div>
                  <label className={labelClass}>City</label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="Patna, Ranchi, Bhopal..."
                    value={contactData.city}
                    onChange={(e) => setContactData({ ...contactData, city: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Query Type</label>
                  <Select
                    options={queryTypeOptions}
                    value={contactData.helpType}
                    onChange={(v) => setContactData({ ...contactData, helpType: v })}
                    aria-label="Query Type"
                    buttonClassName={inputClass}
                    optionClassName="text-[11px] sm:text-sm py-2 sm:py-2.5 uppercase tracking-wide"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Message</label>
                  <textarea
                    className="min-h-16 sm:min-h-28 w-full rounded-lg sm:rounded-xl border border-[#DED1BF] bg-[#FFFCF6] px-2.5 sm:px-3.5 py-2 sm:py-3 text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-wider text-[#111111] outline-none transition-all focus:border-[#2B123C] focus:bg-white focus:ring-2 focus:ring-[#2B123C]/10 placeholder:text-[10px] sm:placeholder:text-xs placeholder:normal-case placeholder:text-[#B0B0B0] placeholder:tracking-normal"
                    placeholder="Details about your inquiry..."
                    rows={4}
                    value={contactData.message}
                    onChange={(e) => setContactData({ ...contactData, message: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="group mt-5 sm:mt-7 flex w-full items-center justify-center gap-2 rounded-lg sm:rounded-xl bg-[#2B123C] hover:bg-[#3D1A52] text-white h-9 sm:h-12 px-5 text-[10px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer transition-all shadow-sm hover:shadow-[0_4px_12px_rgba(201,162,77,0.35)] disabled:opacity-60"
                disabled={contactMutation.isPending}
              >
                <Send className="size-3.5 sm:size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                {contactMutation.isPending ? "Sending..." : "Send Message"}
              </button>
            </form>

            {/* Right column */}
            <div className="flex flex-col gap-5 sm:gap-6 h-full">
              {/* Contact info card */}
              <div className="franchise-card relative overflow-hidden p-5 sm:p-7 rounded-[20px] sm:rounded-[24px] flex-1 flex flex-col justify-center">
                <h3 className="relative text-sm sm:text-md font-bold uppercase tracking-widest text-[#2B123C] mb-4 sm:mb-5">
                  Reach us directly
                </h3>

                <div className="relative space-y-3.5 sm:space-y-4">
                  {[
                    [MapPin, "Head Office", "H.No.-28, opp. Tapasya Complex, Basant Vihar Colony, Anandpuri, Patna, Bihar 800001"],
                    [Phone, "Phone", "+91 90318 45736"],
                    [Mail, "Email", "info@grihabandhu.com"],
                    [Clock, "Office Hours", "Monday – Saturday, 9 AM – 6 PM"],
                  ].map(([Icon, label, value]) => {
                    const IconComp = Icon as typeof MapPin;
                    return (
                      <div
                        key={label as string}
                        className="investment-row flex gap-3 sm:gap-3.5 border-b border-[#F2F2F0] p-3 -mx-3 last:border-b-0 font-satoshi cursor-pointer"
                      >
                        <span className="investment-row-icon grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-[#2B123C]/8 text-[#2B123C]">
                          <IconComp className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-[#2B123C] font-bold">{label as string}</div>
                          <div className="mt-0.5 text-[13px] text-[#4B4B4B] font-semibold leading-snug break-words">{value as string}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* response-time chip */}
                <div className="relative mt-5 sm:mt-6 inline-flex items-center gap-2 rounded-full bg-[#C9A24D]/20 border border-[#C9A24D]/50 px-3.5 py-1.5 text-[11px] font-bold text-[#2B123C]">
                  <Clock className="size-3.5 shrink-0 text-[#2B123C]" />
                  Avg. response time: under 4 hours
                </div>
              </div>

              {/* RKO Founder card */}
              <div className="franchise-card relative overflow-hidden p-5 sm:p-7 rounded-[20px] sm:rounded-[24px]">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A24D]/20 border border-[#C9A24D]/50 px-3 py-1 text-[9px] font-bold uppercase tracking-widest text-[#2B123C] mb-3">
                  <ShieldCheck className="size-3 shrink-0" />
                  RERA Registered · GRB-BIHAR-2026
                </div>
                <h3 className="font-bold text-base sm:text-lg uppercase tracking-wider text-[#2B123C] leading-tight mb-1.5">
                  Talk to Ranjan Kumar Ojha
                </h3>
                <p className="text-xs leading-relaxed text-[#5F6368] font-semibold mb-4 sm:mb-5">
                  Founder & MD, Diarch Group. Direct investor & key territory consultation.
                </p>
                <button
                  type="button"
                  className="group w-full flex items-center justify-center gap-2 rounded-xl bg-[#2B123C] hover:bg-[#3D1A52] text-white h-12 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm hover:shadow-[0_4px_12px_rgba(201,162,77,0.35)]"
                  onClick={() => showToast("Opening WhatsApp for MD direct connection...")}
                >
                  <MessageSquare className="size-4 transition-transform duration-300 group-hover:scale-110" />
                  WhatsApp RKO Directly
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default ContactPage;

"use client";

import { useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { Select, type SelectOption } from "@/components/ui/select";

// Contact enquiries go straight to the backend, not through a Next.js route.
const BACKEND_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

const initialForm = { name: "", phone: "", email: "", city: "", plotSize: "", helpType: "Build a new home", message: "", timeframe: "exploring", consentToContact: false };

const HELP_OPTIONS: SelectOption[] = [
  { value: "Build a new home", label: "Build a new home" },
  { value: "Architecture and design", label: "Architecture and design" },
  { value: "Interiors", label: "Interiors" },
  { value: "Take over an existing project", label: "Take over an existing project" },
  { value: "Franchise enquiry", label: "Franchise enquiry" },
];

const contactSchema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  "@id": "https://www.grihabandhu.com/contact#webpage",
  "name": "Contact GrihaBandhu - Start Your Home Construction Project",
  "description": "Connect with our architects and project specialists to discuss your custom home construction project.",
  "mainEntity": {
    "@type": "LocalBusiness",
    "name": "GrihaBandhu Studio",
    "telephone": "+919031845736",
    "email": "info@grihabandhu.com",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "House No. 28, Vasant Vihar Colony, opp. Tapasya Complex, Boring Road",
      "addressLocality": "Patna",
      "addressRegion": "Bihar",
      "postalCode": "800001",
      "addressCountry": "IN"
    }
  }
};

const STUDIOS: Record<string, { address: string, query: string, label: string }> = {
  patna: {
    address: "House No. 28, Vasant Vihar Colony (opp. Tapasya Complex, Boring Road) Patna, Bihar - 800001",
    query: "Vasant Vihar Colony, opp. Tapasya Complex, Boring Road, Patna, Bihar 800001",
    label: "Patna · Bihar"
  },
  ranchi: {
    address: "Floor no. 4, Unit No. 4010 & 4011, Skyline Building, Kadru, Ranchi, Jharkhand - 834 002.",
    query: "Skyline Building, Kadru, Ranchi, Jharkhand 834002",
    label: "Ranchi · Jharkhand"
  },
  lucknow: {
    address: "Lucknow, Uttar Pradesh",
    query: "Lucknow, Uttar Pradesh",
    label: "Lucknow · Uttar Pradesh"
  },
  delhi: {
    address: "Corporate Office: 3rd Floor, Community Center Commercial Complex Industrial Area, Okhla Phase 1 New Delhi - 110020.",
    query: "Community Center Commercial Complex Industrial Area, Okhla Phase 1 New Delhi 110020",
    label: "New Delhi · Delhi"
  }
};

function ContactFormContent() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [reference, setReference] = useState<string | null>(null);
  const retry = useRef<{ key: string; payload: string } | null>(null);
  const searchParams = useSearchParams();
  const locationParam = searchParams.get('location')?.toLowerCase() || 'patna';
  
  const activeStudio = STUDIOS[locationParam] || STUDIOS.patna;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("sending");
    const source = ["hero", "locations", "referral", "campaign"].includes(searchParams.get("source") ?? "") ? searchParams.get("source")! : "contact";
    const intents: Record<string, string> = { "Build a new home": "construction", "Architecture and design": "design", "Interiors": "interiors", "Take over an existing project": "takeover", "Franchise enquiry": "franchise" };
    const payload = JSON.stringify({ ...Object.fromEntries(Object.entries(form).filter(([, value]) => typeof value !== "string" || value.trim())), source, intent: intents[form.helpType] ?? "consultation" });
    if (!retry.current || retry.current.payload !== payload) retry.current = { key: crypto.randomUUID(), payload };

    try {
      const response = await fetch(`${BACKEND_BASE}/api/v1/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...JSON.parse(payload), idempotencyKey: retry.current.key }),
      });
      if (!response.ok) throw new Error("Could not send");
      const body = await response.json();
      const receipt = body?.data ?? body;
      if (typeof receipt?.reference !== "string" || !/^contact_[0-9a-f-]{36}$/.test(receipt.reference)) throw new Error("No capture reference");
      setReference(receipt.reference);
      retry.current = null;
      setForm(initialForm);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  const update = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (status !== "idle") setStatus("idle");
    setReference(null);
  };

  return (
    <main className="lux-site lux-inner-page lux-contact-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
      />
      <section className="lux-contact-intro">
        <h1>Let&apos;s build something<br /><em>meaningful, together.</em></h1>
        <p>Tell us where you are in your homebuilding journey. We&apos;ll listen first, then help make the next step clear.</p>
      </section>

      <section className="lux-contact-layout">
        <form onSubmit={submit} className="lux-contact-form">
          <div className="lux-contact-form-head">
            <div>
              <span><i aria-hidden="true" /> Project enquiry</span>
              <h2>Tell us about your vision.</h2>
            </div>
            <p><Clock3 size={14} aria-hidden="true" /> Usually takes 2 minutes</p>
          </div>
          <p className="lux-form-helper"><span aria-hidden="true">*</span> Required fields. We&apos;ll only use these details to respond to your enquiry.</p>
          <fieldset className="lux-form-fieldset">
            <legend>Your details</legend>
            <div className="lux-form-row">
              <label>
              <span>Your name *</span>
                <input required autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Your full name" />
              </label>
              <label>
              <span>Email address</span>
                <input type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" />
              </label>
            </div>
            <div className="lux-form-row">
              <label>
              <span>Phone number *</span>
                <input required type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+91 98765 43210" />
              </label>
              <label>
              <span>Project city</span>
                <input autoComplete="address-level2" value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Where are you building?" />
              </label>
            </div>
            <label>
              <span>Plot size</span>
              <input value={form.plotSize} onChange={(e) => update("plotSize", e.target.value)} placeholder="e.g. 30 × 40 ft or 1,200 sq ft" />
            </label>
          </fieldset>
          <div className="flex flex-col gap-[7px]">
            <span className="text-[13px] font-medium tracking-wide text-white/90">How can we help?</span>
            <Select
              dark
              options={HELP_OPTIONS}
              value={form.helpType}
              onChange={(val) => update("helpType", val)}
              buttonClassName="!h-[54px] !bg-white/[0.08] hover:!bg-white/[0.12] !border-white/15 hover:!border-white/35 focus:!border-[#C9A24D]/80 focus:!ring-[#C9A24D]/20 !rounded-[12px] !px-[15px] !text-[1rem] !text-white font-sans transition-all"
              listClassName="!mt-2 !rounded-2xl !border-[#C9923B]/40 !bg-[#161519]/98 !backdrop-blur-2xl !shadow-[0_20px_45px_rgba(0,0,0,0.85),0_0_25px_rgba(201,146,59,0.18)] !p-1.5"
              optionClassName="!text-[14.5px] !rounded-xl !py-2.5 !px-3.5 hover:!bg-[#C9A24D]/15 hover:!text-[#C9A24D]"
            />
          </div>
          <label>
            <span>About your project</span>
            <textarea value={form.message} onChange={(e) => update("message", e.target.value)} placeholder="Land size, project stage, aspirations, or anything else we should know…" rows={5} />
          </label>
          <label>
            <span>When are you planning to start?</span>
            <select aria-label="When are you planning to start?" value={form.timeframe} onChange={(e) => update("timeframe", e.target.value)} className="rounded-xl border border-white/30 bg-[#161519] p-3 text-white">
              <option value="exploring">Still exploring</option><option value="within-3-months">Within 3 months</option><option value="3-6-months">In 3–6 months</option><option value="later">Later</option>
            </select>
          </label>
          <label className="!flex !flex-row items-start gap-3">
            <input type="checkbox" required checked={form.consentToContact} onChange={(e) => update("consentToContact", e.target.checked)} className="!w-5 !h-5" />
            <span>I agree to be contacted about this enquiry and to its handoff to Diarch360 for follow-up.</span>
          </label>
          <div className="lux-form-submit">
            <button type="submit" className="lux-contact-submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send enquiry"} <ArrowRight size={16} />
            </button>
            <p className={`lux-form-status is-${status}`} role="status" aria-live="polite">
              {status === "success" && <><Check size={15} /> Enquiry saved. Your reference: {reference}. Our team can use this to follow up.</>}
              {status === "error" && "We couldn’t confirm this submission. Retry to check the same enquiry, or call or email us directly."}
            </p>
          </div>
        </form>

        <aside className="lux-contact-info">
          <div>
            <span className="lux-contact-info-number">01</span>
            <p className="lux-kicker">Connect with us</p>
            <a href="mailto:info@grihabandhu.com"><Mail size={18} /> <span>info@grihabandhu.com</span></a>
            <a href="tel:+919031845736"><Phone size={18} /> <span>+91 90318 45736</span></a>
          </div>
          <div>
            <span className="lux-contact-info-number">02</span>
            <p className="lux-kicker">Visit our studio</p>
            <p><MapPin size={18} /> <span>{activeStudio.address}</span></p>
            <p><Clock3 size={18} /> <span>Mon-Sat · 9:00 AM-6:00 PM</span></p>
          </div>
        </aside>
      </section>

      <section className="lux-studio-card">
        <div className="lux-studio-copy">
          <p className="lux-kicker opacity-90">Our studio</p>
          <h2>A place for plans,<br /><em>possibilities and people.</em></h2>
          <p>Meet our architects and project specialists, share your site and vision, and leave with a clear picture of what comes next.</p>
          <a href={`https://maps.google.com/?q=${encodeURIComponent(activeStudio.query)}`} target="_blank" rel="noreferrer" className="lux-button">
            Get directions <ArrowRight size={16} />
          </a>
        </div>
        <div className="lux-studio-map">
          <iframe
            title={`GrihaBandhu studio location in ${activeStudio.label.split('·')[0].trim()}`}
            src={`https://maps.google.com/maps?q=${encodeURIComponent(activeStudio.query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <span>{activeStudio.label}</span>
        </div>
      </section>
    </main>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="lux-site lux-inner-page lux-contact-page" style={{ minHeight: '100vh' }}>Loading...</div>}>
      <ContactFormContent />
    </Suspense>
  );
}

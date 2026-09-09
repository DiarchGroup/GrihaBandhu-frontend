"use client";

import { useState } from "react";
import { ArrowRight, Check, Clock3, Mail, MapPin, Phone } from "lucide-react";

// Contact enquiries go straight to the backend, not through a Next.js route.
const BACKEND_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

const initialForm = { name: "", phone: "", email: "", city: "", helpType: "Build a new home", message: "" };

const contactSchema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  "@id": "https://www.grihabandhu.com/contact#webpage",
  "name": "Contact GrihaBandhu — Start Your Home Construction Project",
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

export default function ContactPage() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("sending");
    const payload = Object.fromEntries(Object.entries(form).filter(([, value]) => value.trim()));

    try {
      const response = await fetch(`${BACKEND_BASE}/api/v1/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Could not send");
      setForm(initialForm);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (status !== "idle") setStatus("idle");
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
          </fieldset>
          <label>
            <span>How can we help?</span>
            <select value={form.helpType} onChange={(e) => update("helpType", e.target.value)}>
              <option>Build a new home</option>
              <option>Architecture and design</option>
              <option>Interiors</option>
              <option>Take over an existing project</option>
              <option>Franchise enquiry</option>
            </select>
          </label>
          <label>
            <span>About your project</span>
            <textarea value={form.message} onChange={(e) => update("message", e.target.value)} placeholder="Land size, project stage, aspirations, or anything else we should know…" rows={5} />
          </label>
          <div className="lux-form-submit">
            <button type="submit" className="lux-contact-submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send enquiry"} <ArrowRight size={16} />
            </button>
            <p className={`lux-form-status is-${status}`} role="status" aria-live="polite">
              {status === "success" && <><Check size={15} /> Thank you. We&apos;ll call you within four working hours.</>}
              {status === "error" && "We couldn’t send this just now. Please call or email us directly."}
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
            <p><MapPin size={18} /> <span>House No. 28, Vasant Vihar Colony (opp. Tapasya Complex, <br />( Boring Road) Patna, Bihar - 800001</span></p>
            <p><Clock3 size={18} /> <span>Mon–Sat · 9:00 AM–6:00 PM</span></p>
          </div>
        </aside>
      </section>

      <section className="lux-studio-card">
        <div className="lux-studio-copy">
          <p className="lux-kicker opacity-90">Our studio</p>
          <h2>A place for plans,<br /><em>possibilities and people.</em></h2>
          <p>Meet our architects and project specialists, share your site and vision, and leave with a clear picture of what comes next.</p>
          <a href="https://maps.google.com/?q=Vasant+Vihar+Colony+opp+Tapasya+Complex+Boring+Road+Patna+Bihar+800001" target="_blank" rel="noreferrer" className="lux-button">
            Get directions <ArrowRight size={16} />
          </a>
        </div>
        <div className="lux-studio-map">
          <iframe
            title="GrihaBandhu studio location on Boring Road, Patna"
            src="https://maps.google.com/maps?q=Vasant%20Vihar%20Colony%2C%20opp.%20Tapasya%20Complex%2C%20Boring%20Road%2C%20Patna%2C%20Bihar%20800001&t=&z=15&ie=UTF8&iwloc=&output=embed"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <span>Patna · Bihar</span>
        </div>
      </section>
    </main>
  );
}

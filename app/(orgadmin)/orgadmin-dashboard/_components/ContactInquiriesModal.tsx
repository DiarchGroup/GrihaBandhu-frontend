"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Mail, Phone, MapPin, Ruler, MessageSquare, Clock, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ContactInquiry = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  plot_size?: string;
  plotSize?: string;
  help_type?: string;
  helpType?: string;
  message?: string;
  created_at?: string;
  createdAt?: string;
};

export default function ContactInquiriesModal({
  open,
  inquiries,
  onClose,
}: {
  open: boolean;
  inquiries: ContactInquiry[];
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Recently";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-inquiries-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-[3px] p-3 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-full max-h-[90vh] w-full max-w-[860px] flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-[#C9A24D]/35 bg-[#0E0D0C] shadow-[0_30px_90px_rgba(0,0,0,0.9),0_0_35px_rgba(201,162,77,0.15)] animate-[fadeIn_0.15s_ease-out]">
        {/* Golden top glow */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/50 to-transparent"
        />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 sm:px-7 py-4.5 bg-[#141312]">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#E5C158] ring-1 ring-white/10">
              <Mail className="size-5" strokeWidth={1.8} />
            </span>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="contact-inquiries-title" className="font-[Canela,serif] text-[18px] sm:text-[20px] font-bold text-white!">
                  Contact Inquiries
                </h2>
                {inquiries.length > 0 && (
                  <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
                    {inquiries.length} New
                  </span>
                )}
              </div>
              <p className="text-[12px] text-white/50 mt-0.5">
                Customer inquiries, construction leads, and plot consultation requests.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="size-8.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Modal Body: Scrollable list of inquiries */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 no-scrollbar">
          {inquiries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
              <div className="relative mb-5">
                <div className="absolute -inset-2.5 rounded-full bg-[#C9A24D]/10 blur-xl pointer-events-none" />
                <span className="relative grid size-16 place-items-center rounded-2xl bg-[#171513] text-[#E5C158] ring-1 ring-[#C9A24D]/35 shadow-[0_8px_30px_rgba(201,162,77,0.15)]">
                  <Mail className="size-7 text-[#E5C158]" strokeWidth={1.75} />
                </span>
              </div>
              <h3 className="font-[Canela,serif] text-xl font-bold text-white tracking-wide mb-2">
                No Inquiries Yet
              </h3>
              <p className="max-w-md text-xs sm:text-[13px] text-zinc-400 leading-relaxed">
                Customer leads, architectural consultations, and plot inquiries submitted through the contact page will arrive here in real time.
              </p>
            </div>
          ) : (
            inquiries.map((inq, idx) => {
              const help = inq.help_type || inq.helpType || "Inquiry";
              const plot = inq.plot_size || inq.plotSize;
              const dateText = formatDate(inq.created_at || inq.createdAt);

              return (
                <div
                  key={inq.id || idx}
                  className="rounded-xl border border-white/[0.07] bg-[#141312] p-4 sm:p-5 hover:border-[#C9A24D]/35 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.4)]"
                >
                  {/* Top Row: Name, Badge, Date */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.05]">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-[Canela,serif] text-[16px] font-bold text-white!">
                        {inq.name}
                      </h3>
                      <span className="rounded-full bg-[#C9A24D]/15 border border-[#C9A24D]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#E5C158]">
                        {help}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11.5px] text-white/40 font-mono">
                      <Clock className="size-3.5 text-white/30" />
                      <span>{dateText}</span>
                    </div>
                  </div>

                  {/* Metadata Grid: Phone, Email, City, Plot Size */}
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[12px]">
                    {/* Phone */}
                    <div className="flex items-center gap-2 text-white/75 bg-white/[0.03] rounded-lg px-2.5 py-1.5 border border-white/[0.04]">
                      <Phone className="size-3.5 text-[#C9A24D] shrink-0" />
                      <a href={`tel:${inq.phone}`} className="truncate hover:text-white hover:underline">
                        {inq.phone}
                      </a>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(inq.phone, `${inq.id}-phone`)}
                        title="Copy phone"
                        className="ml-auto text-white/40 hover:text-white"
                      >
                        {copiedId === `${inq.id}-phone` ? (
                          <Check className="size-3 text-[#22C55E]" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    </div>

                    {/* Email */}
                    {inq.email && (
                      <div className="flex items-center gap-2 text-white/75 bg-white/[0.03] rounded-lg px-2.5 py-1.5 border border-white/[0.04]">
                        <Mail className="size-3.5 text-[#C9A24D] shrink-0" />
                        <a href={`mailto:${inq.email}`} className="truncate hover:text-white hover:underline" title={inq.email}>
                          {inq.email}
                        </a>
                      </div>
                    )}

                    {/* City */}
                    {inq.city && (
                      <div className="flex items-center gap-2 text-white/75 bg-white/[0.03] rounded-lg px-2.5 py-1.5 border border-white/[0.04]">
                        <MapPin className="size-3.5 text-[#C9A24D] shrink-0" />
                        <span className="truncate">{inq.city}</span>
                      </div>
                    )}

                    {/* Plot Size */}
                    {plot && (
                      <div className="flex items-center gap-2 text-white/75 bg-white/[0.03] rounded-lg px-2.5 py-1.5 border border-white/[0.04]">
                        <Ruler className="size-3.5 text-[#C9A24D] shrink-0" />
                        <span className="truncate">Plot: {plot}</span>
                      </div>
                    )}
                  </div>

                  {/* Message details */}
                  {inq.message && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-white/[0.05] bg-black/30 p-3 text-[12.5px] leading-relaxed text-white/70">
                      <MessageSquare className="size-3.5 text-[#C9A24D] shrink-0 mt-0.5" />
                      <p className="whitespace-pre-wrap">{inq.message}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-white/[0.08] px-5 sm:px-7 py-3 bg-[#141312]">
          <span className="text-[12px] text-white/45">
            {inquiries.length === 0
              ? "No inquiries recorded"
              : `Showing ${inquiries.length} recent customer ${inquiries.length === 1 ? "inquiry" : "inquiries"}`}
          </span>

          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="h-8.5 rounded-full border border-white/15 bg-transparent px-4 text-[12.5px] text-white/70 hover:bg-white/[0.06] hover:text-white"
          >
            Close
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

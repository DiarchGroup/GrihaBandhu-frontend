"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, Send, Check, PlayCircle, HardHat, Loader2 } from "lucide-react";
import { Select, type SelectOption } from "@/components/ui/select";

const drawingTypeOptions: SelectOption[] = [
  { value: "2D floor plan", label: "2D floor plan" },
  { value: "3D elevation", label: "3D elevation" },
  { value: "Electrical layout", label: "Electrical layout" },
  { value: "Vastu plan", label: "Vastu plan" },
];

type DesignsResponse = {
  documents: Array<{ id: string; title: string; status: string; description: string; fileType: string; fileUrl: string }>;
  revisions: { freeLimit: number; used: number; remaining: number };
};

async function fetchDesigns(): Promise<DesignsResponse> {
  const response = await fetch("/api/designs");
  if (!response.ok) throw new Error("Unable to load designs");
  return response.json();
}

async function submitRevision(input: { drawingType: string; details: string }) {
  const response = await fetch("/api/designs/revisions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? "Unable to submit revision");
  }
  return response.json();
}

const designImageUrls: Record<string, string> = {
  "2d floor plans": "/images/floor_plan.png",
  "3d elevation": "/images/villa_render.png",
  "3d walkthrough": "/images/walkthrough_preview.png",
  "electrical layout": "/images/electrical_layout.png",
  "plumbing layout": "/images/plumbing_layout.png",
  "vastu plan": "/images/vastu_plan.png",
};

export default function DesignsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const [formData, setFormData] = useState({ drawingType: "2D floor plan", details: "" });
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["designs"], queryFn: fetchDesigns });
  
  const revisionMutation = useMutation({
    mutationFn: submitRevision,
    onSuccess: () => {
      showToast(`Revision request submitted for ${formData.drawingType}! Architect will respond within 3 working days.`);
      setFormData({ drawingType: "2D floor plan", details: "" });
      queryClient.invalidateQueries({ queryKey: ["designs"] });
    },
    onError: (error) => showToast(error instanceof Error ? error.message : "Unable to submit revision."),
  });

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.details) {
      showToast("Please enter the revision request details.");
      return;
    }
    revisionMutation.mutate(formData);
  };

  return (
    <div className="space-y-4 sm:space-y-6 font-sans pb-6 sm:pb-8 text-[#111111] animate-fadeIn">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:top-6 sm:right-6 z-[9999] flex sm:max-w-[360px] items-center gap-3 bg-white text-[#111111] px-4 py-3.5 sm:px-5 sm:py-4 rounded-[16px] border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.08)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#22C55E]/10 text-[#22C55E]">
            <Check className="size-3.5" />
          </span>
          <span className="font-inter text-sm font-semibold">{toastText}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 border-b border-[#E5E7EB] pb-3 sm:pb-4">
        <div>
          <h1 className="font-sans text-[20px] sm:text-[29px] lg:text-[30px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none uppercase">
            Designs and drawings
          </h1>
          <p className="mt-1.5 sm:mt-2 font-inter text-xs sm:text-base text-[#6B7280]">
            Villa Ranchi · Project GRB-2026-0412
          </p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#111111] text-white text-xs font-semibold font-inter px-4 py-2.5 hover:-translate-y-0.5 hover:opacity-90 active:translate-y-0 transition-all cursor-pointer shadow-sm w-full sm:w-auto"
          onClick={() => showToast("Downloading all drawings as ZIP...")}
          type="button"
        >
          <Download className="size-4" />
          Download ZIP
        </button>
      </div>

      {isLoading ? (
        <div className="flex h-[40vh] items-center justify-center text-xs uppercase tracking-widest text-[#6B7280]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-6 animate-spin text-[#D6A34A]" />
            <span>Retrieving blueprint vault...</span>
          </div>
        </div>
      ) : (
        <>
          {/* DRAWINGS GRID */}
          <section className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(data?.documents ?? []).map((draw) => (
              <div
                key={draw.title}
                className="bg-white border border-[#E5E7EB] rounded-[20px] shadow-[0_8px_30px_rgba(0,0,0,0.02)] p-4 sm:p-6 hover:-translate-y-1.5 transition-all duration-300 hover:shadow-[0_20px_40px_rgba(0,0,0,0.08)] flex flex-col justify-between group"
              >
                <div>
                  {/* Card Thumbnail Area */}
                  <div className="rounded-xl h-[130px] border border-[#E5E7EB] flex items-center justify-center mb-4 relative overflow-hidden bg-[#FAFAF8] shadow-inner">
                    {designImageUrls[draw.title.toLowerCase()] ? (
                      <img 
                        src={designImageUrls[draw.title.toLowerCase()]} 
                        alt={draw.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <>
                        <div className="absolute size-24 rounded-full border border-dashed border-[#D6A34A]/10 animate-[spin_60s_linear_infinite]" />
                        {draw.fileType === "soon" ? (
                          <PlayCircle className="size-10 text-[#D6A34A]/50 z-10" />
                        ) : (
                          <HardHat className="size-10 text-[#6B7280]/40 z-10" />
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-sans text-sm font-bold text-[#111111] truncate">{draw.title}</h3>
                    <span className={`px-2 py-0.5 text-[9px] font-bold font-mono uppercase tracking-wider rounded-full border ${
                      draw.status === "Approved" 
                        ? "bg-[#22C55E]/10 border-[#22C55E]/20 text-[#22C55E]" 
                        : "bg-[#D6A34A]/10 border-[#D6A34A]/20 text-[#D6A34A]"
                    }`}>
                      {draw.status}
                    </span>
                  </div>
                  <p className="font-inter text-xs text-[#6B7280] leading-relaxed mb-4">{draw.description}</p>
                </div>

                <div className="flex gap-2 border-t border-[#E5E7EB] pt-4 mt-auto">
                  {draw.fileType === "soon" ? (
                    <button
                      className="flex-grow inline-flex items-center justify-center rounded-sm border border-[#E5E7EB] bg-white text-xs font-semibold font-inter text-[#6B7280] h-10 hover:bg-neutral-50 transition-all cursor-pointer"
                      onClick={() => showToast("Walkthrough in production — ready 5 Jul 2026")}
                      type="button"
                    >
                      Coming soon
                    </button>
                  ) : (
                    <>
                      <button
                        className="flex-1 inline-flex items-center justify-center rounded-sm border border-[#E5E7EB] bg-white text-xs font-semibold font-inter text-[#111111] h-10 hover:bg-neutral-50 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer shadow-sm"
                        onClick={() => showToast(`Opening ${draw.title} viewer...`)}
                        type="button"
                      >
                        <Eye className="size-3.5 text-[#6B7280] mr-1.5" />
                        View
                      </button>
                      <button
                        className="flex-1 inline-flex items-center justify-center rounded-sm bg-[#111111] text-white text-xs font-semibold font-inter h-10 hover:opacity-90 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer shadow-sm"
                        onClick={() => showToast(`Downloading ${draw.title} ${draw.fileType.toUpperCase()} from ${draw.fileUrl}...`)}
                        type="button"
                      >
                        <Download className="size-3.5 mr-1.5" />
                        {draw.fileType.toUpperCase()}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </section>

          {/* REVISION REQUEST CARD */}
          <section className="bg-white border border-[#E5E7EB] rounded-[20px] p-4 sm:p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 hover:shadow-[0_20px_40px_rgba(0,0,0,0.05)]">
            <div className="mb-5 sm:mb-6 flex flex-wrap items-center justify-between border-b border-[#E5E7EB] pb-4 gap-3">
              <h2 className="font-sans text-[20px] sm:text-[24px] font-extrabold tracking-[-0.02em] text-[#111111]">Request a revision</h2>
              <span className="px-3.5 py-1.5 bg-[#D6A34A]/10 border border-[#D6A34A]/20 text-[#D6A34A] font-mono text-[11px] sm:text-xs font-bold rounded-full">
                {data?.revisions.remaining ?? 3} of {data?.revisions.freeLimit ?? 3} free revisions remaining
              </span>
            </div>

            <form onSubmit={handleRevisionSubmit} className="space-y-5 sm:space-y-6">
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                <div>
                  <label className="block font-inter text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-2">
                    01 // Drawing type
                  </label>
                  <Select
                    options={drawingTypeOptions}
                    value={formData.drawingType}
                    onChange={(value) => setFormData({ ...formData, drawingType: value })}
                    aria-label="Drawing type"
                    buttonClassName="rounded-sm border-[#E5E7EB] px-4 font-inter text-xs text-[#111111] shadow-sm focus:border-[#D6A34A] focus:ring-[#D6A34A]/10"
                  />
                </div>

                <div>
                  <label className="block font-inter text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-2">
                    02 // Revision request details
                  </label>
                  <input
                    className="h-11 w-full rounded-sm border border-[#E5E7EB] bg-white px-4 font-inter text-xs text-[#111111] outline-none focus:border-[#D6A34A] transition-all placeholder-[#6B7280] shadow-sm"
                    onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                    placeholder="e.g. MASTER BEDROOM LARGER BY 2FT"
                    type="text"
                    value={formData.details}
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-4 sm:gap-6 pt-4 border-t border-[#E5E7EB]">
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#111111] text-white text-sm font-semibold font-inter px-6 py-3 hover:-translate-y-0.5 hover:opacity-90 active:translate-y-0 transition-all cursor-pointer shadow-sm w-full sm:w-auto"
                  disabled={revisionMutation.isPending}
                  type="submit"
                >
                  <Send className="size-4" />
                  Submit revision request
                </button>
                <span className="font-inter text-xs text-[#6B7280] font-medium leading-relaxed">
                  Turnaround: 3 working days. Additional revisions: ₹5,000 each.
                </span>
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

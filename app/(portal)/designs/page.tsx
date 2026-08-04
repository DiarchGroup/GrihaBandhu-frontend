"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  LayoutGrid,
  Download,
  Upload,
  Check,
  Eye,
  Share2,
  MoreHorizontal,
  Box,
  ClipboardList,
  Cpu,
  ShieldCheck,
  Clock,
  FileText,
  Calendar,
  User,
  HardHat,
  Send,
  Loader2,
  FileDown
} from "lucide-react";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import PermissionGate from "@/components/dashboard/PermissionGate";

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

// Project-scoped drawings (needs drawing:view, enforced server-side).
async function fetchDesigns(projectId: string): Promise<DesignsResponse> {
  const payload = await fetchProjectResource<unknown>(projectId, "designs");
  if (isForbidden(payload)) throw new Error("Unable to load designs");
  return toDesignsResponse(payload);
}

function toDesignsResponse(raw: unknown): DesignsResponse {
  const root: any = (raw as any)?.data ?? raw ?? {};
  if (Array.isArray(root?.documents) && root?.revisions) return root as DesignsResponse;

  const list: any[] = Array.isArray(root)
    ? root
    : root.documents ?? root.designs ?? root.drawings ?? root.items ?? [];

  const rev = root.revisions ?? {};
  const freeLimit = Number(rev.freeLimit ?? rev.free_limit ?? 0) || 0;
  const used = Number(rev.used ?? 0) || 0;

  return {
    documents: list.map((d: any, i: number) => ({
      id: String(d?.id ?? `design-${i}`),
      title: String(d?.title ?? d?.name ?? d?.drawingType ?? `Drawing ${i + 1}`),
      status: String(d?.status ?? "pending"),
      description: String(d?.description ?? d?.notes ?? ""),
      fileType: String(d?.fileType ?? d?.file_type ?? d?.type ?? "pdf"),
      fileUrl: String(d?.fileUrl ?? d?.file_url ?? d?.url ?? ""),
    })),
    revisions: {
      freeLimit,
      used,
      remaining: Number(rev.remaining ?? Math.max(0, freeLimit - used)) || 0,
    },
  };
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
  "2d floor plans": "/images/floor_plan.webp",
  "3d elevation": "/images/villa_render.webp",
  "3d walkthrough": "/images/walkthrough_preview.webp",
  "electrical layout": "/images/electrical_layout.webp",
  "plumbing layout": "/images/plumbing_layout.webp",
  "vastu plan": "/images/vastu_plan.webp",
};

// ─── Local metadata repository for drawings ──────────────────────────────────
const drawingMetadata: Record<string, {
  dwgId: string;
  rev: string;
  appDate: string;
  reviewer: string;
  size: string;
  pages: string;
  sub: string;
}> = {
  "2d floor plans": { dwgId: "DWG-2026-A01", rev: "Rev 4.2", appDate: "12 May 2026", reviewer: "Studio Axis", size: "32 MB", pages: "1 Page", sub: "Ground & First Floor layout" },
  "3d elevation": { dwgId: "DWG-2026-E05", rev: "Rev 2.1", appDate: "28 May 2026", reviewer: "Studio Axis", size: "48 MB", pages: "3 Pages", sub: "North & South Facade render" },
  "3d walkthrough": { dwgId: "DWG-2026-W09", rev: "Rev 1.0", appDate: "Pending", reviewer: "Studio Axis", size: "185 MB", pages: "Video", sub: "Full walkthrough animation" },
  "electrical layout": { dwgId: "DWG-2026-EL12", rev: "Rev 3.0", appDate: "05 Jun 2026", reviewer: "PM Ranjan", size: "18 MB", pages: "2 Pages", sub: "Load balancing & conduits" },
  "plumbing layout": { dwgId: "DWG-2026-PL08", rev: "Rev 1.2", appDate: "10 Jun 2026", reviewer: "PM Ranjan", size: "15 MB", pages: "2 Pages", sub: "Water lines & drainage layout" },
  "vastu plan": { dwgId: "DWG-2026-V03", rev: "Rev 1.0", appDate: "15 Jun 2026", reviewer: "Studio Axis", size: "8 MB", pages: "1 Page", sub: "Compliance zone map report" },
};

export default function DesignsPage() {
  return (
    <PermissionGate permission={PERMISSIONS.drawingView} title="Designs">
      <DesignsContent />
    </PermissionGate>
  );
}

function DesignsContent() {
  const { projectId } = useProjectAccess();
  const [toastText, setToastText] = useState<string | null>(null);
  const [formData, setFormData] = useState({ drawingType: "2D floor plan", details: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["designs", projectId],
    queryFn: () => fetchDesigns(projectId),
    retry: false,
  });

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

  const filterOptions = [
    "All",
    "Architecture",
    "Structure",
    "Electrical",
    "MEP",
    "Interior",
    "Landscape",
    "Approved",
    "Pending",
    "Latest"
  ];

  return (
    <div className="min-h-screen bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans pb-16 text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-4 right-4 z-[9999] flex max-w-[340px] items-center gap-3 bg-white/95 backdrop-blur-md text-[#0D0B0E] px-4.5 py-4 rounded-2xl border border-black/[0.05] shadow-[0_20px_50px_rgba(43,18,60,0.06)] animate-fadeIn select-none font-sans">
          <span className="grid size-6 place-items-center rounded-full bg-[#2B123C]/10 text-[#2B123C]">
            <Check className="size-3.5" />
          </span>
          <span className="text-[12.5px] font-bold leading-tight">{toastText}</span>
        </div>
      )}

      {/* ── 1. HERO SECTION: Premium Document Header ──────────────────────── */}
      <div className="pt-2 pb-4 space-y-4">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-[#C9A24D] uppercase leading-none block mb-1">
            Design Library
          </span>
          <h1 className="font-serif font-medium text-[42px] sm:text-[56px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
            Villa Ranchi
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[11.5px] text-zinc-500 font-sans">
            <span className="flex items-center gap-1.5">
              <Box className="size-3.5 text-zinc-400" />
              Project <strong className="text-[#0D0B0E] font-bold">GRB-2026-0412</strong>
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <ClipboardList className="size-3.5 text-zinc-400" />
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">127</span> Drawings
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <Cpu className="size-3.5 text-zinc-400" />
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">18</span> Revisions
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-zinc-400" />
              <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">96%</span> Approved
            </span>
            <span className="size-1 bg-zinc-300 rounded-full" />
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-zinc-400" />
              Last Updated Today
            </span>
          </div>
        </div>

        {/* Horizontal filter chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 select-none border-b border-black/[0.04] pb-4">
          {["Architect", "Structural", "Electrical", "Plumbing", "Interior", "Landscape"].map((chip) => (
            <button
              key={chip}
              onClick={() => showToast(`Filtering by ${chip} category...`)}
              className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full hover:bg-zinc-50 transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* ── 2. FILTERS & TOOLBAR ──────────────────────────────────────────── */}
      <div className="space-y-4">
        {/* elegant pills filter */}
        <div className="flex flex-wrap items-center gap-2 select-none">
          {filterOptions.map((opt) => {
            const active = activeFilter === opt;
            return (
              <button
                key={opt}
                onClick={() => {
                  setActiveFilter(opt);
                  showToast(`Switched view to ${opt}`);
                }}
                className={cn(
                  "px-4 py-2 rounded-full text-[11.5px] font-sans transition-all cursor-pointer border",
                  active
                    ? "bg-[#2B123C] border-[#2B123C] text-white font-semibold shadow-sm"
                    : "bg-white/60 border-black/[0.03] text-zinc-500 hover:bg-white hover:text-[#0D0B0E]"
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {/* refined toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 select-none">
          {/* Left search */}
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
              <Search className="size-4 text-zinc-400" />
            </span>
            <input
              type="text"
              placeholder="Search drawings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-full border border-black/[0.04] bg-white text-xs text-[#0D0B0E] placeholder-zinc-400/80 focus:outline-none focus:border-[#2B123C] transition-all shadow-inner"
            />
          </div>

          {/* Right ghost buttons + Upload revision */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => showToast("Opening filters sheet...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <SlidersHorizontal className="size-3.5 text-zinc-400" />
              Filter
            </button>
            <button
              onClick={() => showToast("Toggling sort options...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <ArrowUpDown className="size-3.5 text-zinc-400" />
              Sort
            </button>
            <button
              onClick={() => showToast("Toggling layout grid/list view...")}
              className="h-11 px-3.5 rounded-full bg-white border border-black/[0.04] text-zinc-650 hover:bg-zinc-50 transition-all flex items-center justify-center cursor-pointer shadow-sm"
              title="Grid/List Toggle"
            >
              <LayoutGrid className="size-4 text-zinc-400" />
            </button>
            <button
              onClick={() => showToast("Downloading all drawings as ZIP...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-[#0D0B0E] hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="size-3.5 text-zinc-400" />
              Download All
            </button>

            {/* Primary green button */}
            <button
              onClick={() => {
                const el = document.getElementById("revision-form-section");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="h-11 px-6 rounded-full bg-[#2B123C] hover:bg-[#3D1A52] text-white text-[11.5px] font-bold transition-all flex items-center gap-1.5 shadow-sm shadow-[#2B123C]/15 hover:scale-[1.02] hover:-translate-y-[1px] cursor-pointer"
            >
              <Upload className="size-3.5" />
              Upload Revision
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. DRAWINGS GRID (32px Grid Gap, 28px Card Padding) ────────────── */}
      {isLoading ? (
        <div className="flex h-[40vh] items-center justify-center bg-white/50 backdrop-blur-sm rounded-[24px] border border-black/[0.04] luxury-shadow">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-6 animate-spin text-[#2B123C]" />
            <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing blueprints...</span>
          </div>
        </div>
      ) : (
        <>
          <section className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {(data?.documents ?? []).map((draw) => {
              const meta = drawingMetadata[draw.title.toLowerCase()] ?? {
                dwgId: `DWG-2026-U${draw.id}`,
                rev: "Rev 1.0",
                appDate: draw.status === "Approved" ? "18 Jun 2026" : "Pending",
                reviewer: "Studio Axis",
                size: "12 MB",
                pages: "2 Pages",
                sub: draw.description
              };

              const imgKey = draw.title.toLowerCase();
              const hasImage = designImageUrls[imgKey];

              // Filter state condition check
              if (activeFilter === "Approved" && draw.status !== "Approved") return null;
              if (activeFilter === "Pending" && draw.status === "Approved") return null;
              if (searchQuery && !draw.title.toLowerCase().includes(searchQuery.toLowerCase())) return null;

              return (
                <div
                  key={draw.id}
                  className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm hover:shadow-[0_24px_56px_rgba(0,0,0,0.06)] hover:-translate-y-1.5 hover:border-[#2B123C]/20 transition-all duration-300 flex flex-col justify-between group relative min-h-[380px]"
                >
                  <div>
                    {/* Image Area with 24px corner radius and gradient overlay */}
                    <div className="rounded-[24px] aspect-[16/9] border border-black/[0.03] flex items-center justify-center mb-5.5 relative overflow-hidden bg-[#FFFCF6] shadow-inner select-none">
                      {hasImage ? (
                        <img
                          src={designImageUrls[imgKey]}
                          alt={draw.title}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1000ms] ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                          <div className="absolute size-24 rounded-full border border-dashed border-[#C9A24D]/10 animate-[spin_60s_linear_infinite]" />
                          <HardHat className="size-9 text-zinc-400/40 z-10" />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                      {/* Top Right elegant glass status badge */}
                      <div className="absolute top-3.5 right-3.5 z-20">
                        <span
                          className={cn(
                            "px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest rounded-full border backdrop-blur-md",
                            draw.status === "Approved"
                              ? "bg-[#2B123C]/15 border-[#2B123C]/25 text-[#2B123C]"
                              : draw.status === "In Review"
                                ? "bg-[#C9A24D]/15 border-[#C9A24D]/25 text-[#C9A24D]"
                                : draw.fileType === "soon"
                                  ? "bg-zinc-500/15 border-zinc-500/25 text-zinc-500"
                                  : "bg-red-500/15 border-red-500/25 text-red-650"
                          )}
                        >
                          {draw.status === "Approved" ? "Approved" : draw.fileType === "soon" ? "Coming Soon" : "In Review"}
                        </span>
                      </div>
                    </div>

                    {/* Title and subtitle (Canela heading vs Satoshi sub) */}
                    <div className="flex flex-col text-left mb-4.5">
                      <h3 className="font-serif font-medium text-[22px] sm:text-[24px] tracking-[-0.03em] leading-tight text-[#0D0B0E] truncate">
                        {draw.title}
                      </h3>
                      <p className="font-sans font-normal text-xs text-[#6B7280] leading-normal mt-1 truncate">
                        {meta.sub}
                      </p>
                    </div>

                    {/* Elegant drawing metadata info block */}
                    {draw.fileType === "soon" ? (
                      /* Walkthrough Empty State Card */
                      <div className="py-2.5 px-4 bg-[#FFFCF6]/75 border border-black/[0.03] rounded-2xl space-y-2.5 text-left mb-4 select-none">
                        <div className="flex items-center gap-2">
                          <span className="size-2 bg-[#C9A24D] rounded-full animate-ping" />
                          <span className="text-[10px] font-sans font-normal text-[#6B7280]">
                            Walkthrough is currently rendering.
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-200/50 rounded-full overflow-hidden relative">
                          <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#2B123C] to-[#C9A24D] rounded-full animate-[progressPulse_1.8s_infinite]" style={{ width: "65%" }} />
                        </div>
                        <div className="flex justify-between items-center text-[9px] text-zinc-400 font-bold uppercase">
                          <span>Progress: 65%</span>
                          <span>Estimated: 2 Days</span>
                        </div>
                      </div>
                    ) : (
                      /* Main parameters metadata */
                      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-[11px] pb-5 border-b border-black/[0.04] mb-4.5 text-left select-none">
                        <div className="flex items-center gap-2 text-zinc-500">
                          <FileText className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">
                            ID: <strong className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{meta.dwgId}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Cpu className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">
                            Rev: <strong className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{meta.rev}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Calendar className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">
                            Date: <strong className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{meta.appDate}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-500">
                          <User className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">
                            Reviewer: <strong className="font-sans font-bold text-[#0D0B0E]">{meta.reviewer}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-500">
                          <Box className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">
                            Size: <strong className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{meta.size}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-500">
                          <FileDown className="size-3.5 text-zinc-400 shrink-0" />
                          <span className="truncate">
                            Pages: <strong className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{meta.pages}</strong>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Elegant actions bottom bar */}
                  <div className="h-10 relative flex items-center justify-between mt-auto">
                    {draw.fileType === "soon" ? (
                      <button
                        onClick={() => showToast("walkthrough rendering — estimated 2 days")}
                        className="w-full h-10 rounded-full border border-black/[0.04] bg-[#FFFCF6]/50 text-[11px] font-bold text-zinc-450 cursor-not-allowed select-none"
                      >
                        Walking through pipeline...
                      </button>
                    ) : (
                      <>
                        {/* Primary View Action (Always Visible) */}
                        <button
                          onClick={() => showToast(`Opening ${draw.title} viewer...`)}
                          className="h-9 px-4.5 rounded-full bg-[#2B123C]/5 hover:bg-[#2B123C]/10 text-[#2B123C] text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm group-hover:scale-[1.02]"
                        >
                          <Eye className="size-3.5" />
                          Preview
                        </button>

                        {/* Faded row of icon actions (Fades in on card hover) */}
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 select-none">
                          <button
                            onClick={() => showToast(`Downloading ${draw.title} ${draw.fileType.toUpperCase()}...`)}
                            className="size-8 rounded-full border border-black/[0.05] bg-white text-zinc-500 hover:text-[#0D0B0E] hover:bg-[#FFFCF6] transition-all flex items-center justify-center cursor-pointer shadow-sm"
                            title={`Download ${draw.fileType.toUpperCase()}`}
                          >
                            <Download className="size-3.5" />
                          </button>
                          <button
                            onClick={() => showToast(`Generating share token for ${draw.title}...`)}
                            className="size-8 rounded-full border border-black/[0.05] bg-white text-zinc-500 hover:text-[#0D0B0E] hover:bg-[#FFFCF6] transition-all flex items-center justify-center cursor-pointer shadow-sm"
                            title="Share link"
                          >
                            <Share2 className="size-3.5" />
                          </button>
                          <button
                            onClick={() => showToast("Opening settings parameters...")}
                            className="size-8 rounded-full border border-black/[0.05] bg-white text-zinc-500 hover:text-[#0D0B0E] hover:bg-[#FFFCF6] transition-all flex items-center justify-center cursor-pointer shadow-sm"
                            title="More options"
                          >
                            <MoreHorizontal className="size-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* REVISION REQUEST CARD */}
          <section id="revision-form-section" className="bg-white border border-black/[0.04] rounded-[24px] p-8 shadow-sm transition-all duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.04)] text-left select-none mt-10">
            <div className="mb-6 flex flex-wrap items-center justify-between border-b border-black/[0.04] pb-4.5 gap-3">
              <h2 className="font-serif font-medium text-[22px] sm:text-[26px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">
                Request a revision
              </h2>
              <span className="px-3.5 py-1 bg-[#C9A24D]/10 border border-[#C9A24D]/20 text-[#C9A24D] font-mono text-[11px] font-bold rounded-full">
                <span className="font-semibold tabular-nums tracking-[-0.02em]">{data?.revisions.remaining ?? 3}</span> of <span className="font-semibold tabular-nums tracking-[-0.02em]">{data?.revisions.freeLimit ?? 3}</span> revisions left
              </span>
            </div>

            <form onSubmit={handleRevisionSubmit} className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block font-sans text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                    01 // Drawing type
                  </label>
                  <Select
                    options={drawingTypeOptions}
                    value={formData.drawingType}
                    onChange={(value) => setFormData({ ...formData, drawingType: value })}
                    aria-label="Drawing type"
                    buttonClassName="rounded-full border-black/[0.05] bg-[#FFFCF6]/50 px-5.5 h-11 font-sans text-xs text-[#0D0B0E] shadow-inner focus:border-[#2B123C] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-sans text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                    02 // Revision request details
                  </label>
                  <input
                    className="h-11 w-full rounded-full border border-black/[0.05] bg-[#FFFCF6]/50 px-5.5 font-sans text-xs text-[#0D0B0E] outline-none shadow-inner focus:border-[#2B123C] focus:bg-white transition-all placeholder-zinc-400/80"
                    onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                    placeholder="e.g. MASTER BEDROOM LARGER BY 2FT"
                    type="text"
                    value={formData.details}
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-6 pt-5 border-t border-black/[0.04]">
                <button
                  className="h-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#2B123C] hover:bg-[#3D1A52] text-white text-sm font-bold px-8 hover:-translate-y-0.5 transition-all cursor-pointer shadow-sm shadow-[#2B123C]/15"
                  disabled={revisionMutation.isPending}
                  type="submit"
                >
                  {revisionMutation.isPending ? (
                    <><Loader2 className="size-4 animate-spin" /> Submitting...</>
                  ) : (
                    <><Send className="size-4" /> Submit revision request</>
                  )}
                </button>
                <span className="font-sans font-normal text-xs text-[#6B7280]">
                  Turnaround: 3 working days. Additional revisions: <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">₹5,000</span> each.
                </span>
              </div>
            </form>
          </section>
        </>
      )}

      {/* CSS custom keyframe definitions for empty states */}
      <style jsx global>{`
        @keyframes progressPulse {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentUser } from "@/lib/me";
import { useProjectAccess } from "@/lib/client/project-access-context";
import {
  fetchProjectResource,
  isForbidden,
  writeProjectResource,
} from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";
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
  FileDown,
  Layers,
  Zap,
  Droplets,
  Sofa,
  TreePine,
  ArrowRight,
  History,
  MapPin,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Sparkles,
  CloudLightning,
  Cloud
} from "lucide-react";
import DrawingAddRow from "@/features/ai-planner/components/drawing-add-row";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const drawingTypeOptions: SelectOption[] = [
  { value: "2D floor plan", label: "2D floor plan" },
  { value: "3D elevation", label: "3D elevation" },
  { value: "Electrical layout", label: "Electrical layout" },
  { value: "Vastu plan", label: "Vastu plan" },
];

type DesignDocument = {
  id: string;
  title: string;
  status: string;
  description: string;
  fileType: string;
  version?: string;
  fileUrl: string;
  sortOrder?: number;
  source?: "catalog" | "ai-planner";
  floor?: string;
  drawingType?: string;
  sessionId?: string;
  bytes?: number;
  createdAt?: string;
};

type DesignsResponse = {
  documents: DesignDocument[];
  revisions: { freeLimit: number; used: number; remaining: number };
};

function normalizeDesignsPayload(raw: unknown): DesignsResponse {
  const root = (raw as { data?: unknown } | null)?.data ?? raw;
  const body = root as Record<string, unknown> | null;
  const docs = Array.isArray(body?.documents) ? body!.documents : [];
  const rev = (body?.revisions ?? body?.revisionQuota ?? {}) as Record<string, unknown>;

  return {
    documents: docs.map((entry, i) => {
      const d = entry as Record<string, unknown>;
      return {
        id: String(d.id ?? `doc-${i}`),
        title: String(d.title ?? "Drawing"),
        status: String(d.status ?? "In Review"),
        description: String(d.description ?? ""),
        fileType: String(d.fileType ?? d.file_type ?? ""),
        version: d.version != null ? String(d.version) : undefined,
        fileUrl: String(d.fileUrl ?? d.file_url ?? ""),
        sortOrder:
          typeof d.sortOrder === "number"
            ? d.sortOrder
            : typeof d.sort_order === "number"
              ? d.sort_order
              : undefined,
        source: d.source === "ai-planner" ? "ai-planner" : "catalog",
        floor: d.floor != null ? String(d.floor) : undefined,
        drawingType:
          d.drawingType != null
            ? String(d.drawingType)
            : d.drawing_type != null
              ? String(d.drawing_type)
              : undefined,
        sessionId:
          d.sessionId != null
            ? String(d.sessionId)
            : d.session_id != null
              ? String(d.session_id)
              : undefined,
        bytes: typeof d.bytes === "number" ? d.bytes : undefined,
        createdAt:
          d.createdAt != null
            ? String(d.createdAt)
            : d.created_at != null
              ? String(d.created_at)
              : undefined,
      } satisfies DesignDocument;
    }),
    revisions: {
      freeLimit: Number(rev.freeLimit ?? rev.free_limit ?? 3),
      used: Number(rev.used ?? 0),
      remaining: Number(rev.remaining ?? 3),
    },
  };
}

// Fallback thumbs only when a catalog row has no real image URL.
const designImageUrls: Record<string, string> = {
  "2d floor plans": "/images/floor_plan.webp",
  "3d elevation": "/images/villa_render.webp",
  "3d walkthrough": "/images/walkthrough_preview.webp",
  "electrical layout": "/images/electrical_layout.webp",
  "plumbing layout": "/images/plumbing_layout.webp",
  "vastu plan": "/images/vastu_plan.webp",
};

function thumbnailFor(doc: DesignDocument): string | null {
  if (doc.fileUrl && (doc.source === "ai-planner" || doc.fileUrl.startsWith("/api/"))) {
    return doc.fileUrl;
  }
  if (doc.fileUrl && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(doc.fileUrl)) {
    return doc.fileUrl;
  }
  return designImageUrls[doc.title.toLowerCase()] ?? null;
}

function categoryFor(doc: DesignDocument): string {
  if (doc.source === "ai-planner") return "AI Studio";
  const t = `${doc.title} ${doc.drawingType ?? ""}`.toLowerCase();
  if (/electric/.test(t)) return "Electrical";
  if (/plumb/.test(t)) return "Plumbing";
  if (/struct|column|beam|slab/.test(t)) return "Structure";
  if (/interior|furniture|sofa/.test(t)) return "Interior";
  if (/landscape|garden|terrace/.test(t)) return "Landscape";
  return "Architecture";
}

function formatBytes(bytes?: number): string {
  if (bytes == null || !Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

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

const categoryIcons: Record<string, React.ElementType> = {
  "All": Layers,
  "AI Studio": Sparkles,
  "Architecture": Box,
  "Structure": HardHat,
  "Electrical": Zap,
  "Plumbing": Droplets,
  "Interior": Sofa,
  "Landscape": TreePine,
};

export default function DesignsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const [formData, setFormData] = useState({ drawingType: "2D floor plan", details: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const { projectId } = useProjectAccess();
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const projectName = project && !isForbidden(project) ? (project.project?.projectName ?? project.project?.project_name ?? project.project?.name ?? project.projectName ?? project.project_name ?? project.name ?? "Loading...") : "Loading...";
  const clientName = project && !isForbidden(project) ? (project.project?.customerName ?? project.project?.customer_name ?? project.project?.customer ?? project.customerName ?? project.customer_name ?? project.customer ?? "Loading...") : "Loading...";
  const projectLocation = project && !isForbidden(project) ? (project.project?.location ?? project.location ?? "Loading...") : "Loading...";

  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["designs", projectId],
    queryFn: async () => {
      const payload = await fetchProjectResource<unknown>(projectId, "designs");
      if (isForbidden(payload)) {
        throw new Error("You do not have access to designs on this project.");
      }
      return normalizeDesignsPayload(payload);
    },
    enabled: !!projectId,
    retry: false,
  });
  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: fetchCurrentUser });

  const documents = data?.documents ?? [];
  const aiCount = documents.filter((d) => d.source === "ai-planner").length;

  // Which drawing types already exist per floor, so the on-demand row offers each
  // type once. Keyed by floor label because that is what the planner allocates
  // rooms to and what the drawings endpoint takes.
  const typesByFloor = new Map<string, Set<string>>();
  for (const doc of documents) {
    if (doc.source !== "ai-planner" || !doc.floor || !doc.drawingType) continue;
    const set = typesByFloor.get(doc.floor) ?? new Set<string>();
    set.add(doc.drawingType);
    typesByFloor.set(doc.floor, set);
  }
  const approvedCount = documents.filter((d) => d.status === "Approved").length;

  const filteredDocuments = documents.filter((draw) => {
    if (activeCategory !== "All" && categoryFor(draw) !== activeCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      draw.title.toLowerCase().includes(q) ||
      draw.description.toLowerCase().includes(q) ||
      (draw.floor?.toLowerCase().includes(q) ?? false) ||
      (draw.drawingType?.toLowerCase().includes(q) ?? false)
    );
  });

  const revisionMutation = useMutation({
    mutationFn: (input: { drawingType: string; details: string }) =>
      writeProjectResource(projectId, "designs/revisions", input),
    onSuccess: () => {
      showToast(`Revision request submitted for ${formData.drawingType}! Architect will respond within 3 working days.`);
      setFormData({ drawingType: "2D floor plan", details: "" });
      queryClient.invalidateQueries({ queryKey: ["designs", projectId] });
    },
    onError: (err) => showToast(err instanceof Error ? err.message : "Unable to submit revision."),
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

  const categories = [
    "All",
    "AI Studio",
    "Architecture",
    "Structure",
    "Electrical",
    "Plumbing",
    "Interior",
    "Landscape",
  ];

  return (
    <PermissionGate permission={PERMISSIONS.drawingView} title="Designs & Drawings">
      <div className="flex-1 flex flex-col overflow-hidden bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 font-sans text-[#0D0B0E] animate-fadeIn rounded-[24px] border border-black/[0.04] shadow-sm">

      {/* Subtle background noise and ambient gradient */}
      <div className="pointer-events-none fixed inset-0 opacity-[0.25] mix-blend-overlay z-0" style={{ backgroundImage: "url('https://grainy-gradients.vercel.app/noise.svg')" }}></div>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/60 via-[#FCFAF6]/80 to-[#FCFAF6] z-0"></div>

      {/* TOAST */}
      {toastText && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 bg-[#111111]/90 backdrop-blur-xl text-white px-5 py-3.5 rounded-full border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.15)] animate-fadeInUp select-none font-sans">
          <CheckCircle2 className="size-4 text-[#D4A34A]" />
          <span className="text-[13px] font-medium leading-tight">{toastText}</span>
        </div>
      )}

      <div className="relative z-10 max-w-[1400px] mx-auto space-y-12">
        {/* ── 1. HERO SECTION ──────────────────────── */}
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-end">

          {/* Left: Project Details */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white border border-[#ECE6DD] rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.02)] mb-5">
                <span className="size-2 rounded-full bg-[#2B0A45] animate-pulse" />
                <span className="text-[10px] font-bold tracking-[0.15em] text-[#2B0A45] uppercase">Design Library</span>
              </div>
              <h1 className="font-header text-[48px] md:text-[64px] tracking-[-0.04em] leading-[1] text-[#0D0B0E] mb-6">
                {projectName}
              </h1>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">Project ID</p>
                <p className="text-[13px] font-medium text-[#0D0B0E] break-all">{projectId}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">Client</p>
                <div className="flex items-center gap-1.5">
                  <User className="size-3 text-[#D4A34A]" />
                  <p className="text-[13px] font-medium text-[#0D0B0E] break-words">
                    {clientName}
                  </p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">Architect</p>
                <p className="text-[13px] font-medium text-[#0D0B0E]">Studio Axis</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">Location</p>
                <div className="flex items-center gap-1.5">
                  <MapPin className="size-3 text-[#D4A34A] shrink-0" />
                  <p className="text-[13px] font-medium text-[#0D0B0E] break-words">{projectLocation}</p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94]">Last Updated</p>
                <p className="text-[13px] font-medium text-[#0D0B0E]">Today, 10:45 AM</p>
              </div>
            </div>
          </div>

          {/* Right: Floating Stats Cards */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                label: "Drawings",
                val: isLoading ? "…" : String(documents.length),
                icon: ClipboardList,
              },
              {
                label: "AI Studio",
                val: isLoading ? "…" : String(aiCount),
                icon: Sparkles,
              },
              {
                label: "Approved",
                val: isLoading ? "…" : String(approvedCount),
                icon: ShieldCheck,
              },
              {
                label: "Revisions left",
                val: isLoading ? "…" : String(data?.revisions.remaining ?? "—"),
                icon: History,
              },
            ].map((stat, i) => (
              <div key={i} className="bg-white/80 backdrop-blur-xl border border-[#ECE6DD] rounded-[24px] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(43,10,69,0.06)] group">
                <stat.icon className="size-5 text-[#8F8A94] group-hover:text-[#2B0A45] transition-colors mb-4" />
                <p className="text-[28px] font-medium tracking-tight text-[#0D0B0E] leading-none mb-1.5">{stat.val}</p>
                <p className="text-[11px] font-medium text-[#8F8A94]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── 2. SEGMENTED CONTROLS & TOOLBAR ──────────────────────── */}
        <div className="space-y-6">

          {/* Segmented Controls */}
          <div className="inline-flex p-1.5 bg-white/60 backdrop-blur-md border border-[#ECE6DD] rounded-full overflow-x-auto max-w-full hide-scrollbar shadow-[0_2px_10px_rgba(0,0,0,0.01)]">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              const Icon = categoryIcons[cat];
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] transition-all duration-300 ease-out whitespace-nowrap",
                    active
                      ? "bg-[#2B0A45] text-white font-medium shadow-[0_4px_15px_rgba(43,10,69,0.25)] scale-100"
                      : "text-[#65606B] hover:text-[#0D0B0E] hover:bg-white/80 scale-95 hover:scale-100"
                  )}
                >
                  <Icon className={cn("size-3.5", active ? "text-[#D4A34A]" : "")} />
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Search & Actions */}
    

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">

            {/* Search */}
            <div className="relative w-full lg:max-w-md group">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                <Search className="size-4 text-[#A8A3AD] group-focus-within:text-[#2B0A45] transition-colors" />
              </div>
              <input
                type="text"
                placeholder="Search drawings by ID, title, or reviewer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-12 pl-11 pr-5 rounded-full bg-white border border-[#ECE6DD] text-[13px] text-[#0D0B0E] placeholder:text-[#A8A3AD] focus:outline-none focus:ring-4 focus:ring-[#2B0A45]/10 focus:border-[#2B0A45]/30 transition-all shadow-[0_2px_10px_rgba(0,0,0,0.01)]"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <button className="h-12 px-5 rounded-full bg-white border border-[#ECE6DD] text-[12px] font-medium text-[#4A4551] hover:text-[#0D0B0E] hover:border-[#D0C9D6] transition-all flex items-center gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-0.5">
                <SlidersHorizontal className="size-3.5" /> Filter
              </button>
              <button className="h-12 px-5 rounded-full bg-white border border-[#ECE6DD] text-[12px] font-medium text-[#4A4551] hover:text-[#0D0B0E] hover:border-[#D0C9D6] transition-all flex items-center gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-0.5">
                <ArrowUpDown className="size-3.5" /> Sort
              </button>
              <button className="size-12 rounded-full bg-white border border-[#ECE6DD] text-[#4A4551] hover:text-[#0D0B0E] transition-all flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-0.5">
                <LayoutGrid className="size-4" />
              </button>
              <button className="h-12 px-5 rounded-full bg-white border border-[#ECE6DD] text-[12px] font-medium text-[#4A4551] hover:text-[#0D0B0E] hover:border-[#D0C9D6] transition-all flex items-center gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-0.5">
                <Download className="size-3.5" /> Download All
              </button>

              <button
                onClick={() => document.getElementById("revision-form-section")?.scrollIntoView({ behavior: "smooth" })}
                className="h-12 px-6 rounded-full bg-[#2B0A45] hover:bg-[#1E0632] text-white text-[13px] font-medium transition-all flex items-center gap-2 shadow-[0_8px_20px_rgba(43,10,69,0.2)] hover:shadow-[0_12px_24px_rgba(43,10,69,0.3)] hover:-translate-y-0.5 relative overflow-hidden group ml-auto lg:ml-2"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
                <Upload className="size-3.5 text-[#D4A34A]" /> Upload Revision
              </button>
            </div>
          </div>
        </div>

        {/* ── 3. DRAWINGS GRID (Apple-inspired Cards) ──────────────────────── */}
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white/50 backdrop-blur-md rounded-[24px] border border-[#ECE6DD] p-3 h-[380px] animate-pulse shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
                <div className="w-full aspect-[16/9] bg-zinc-200/50 rounded-[18px] mb-4"></div>
                <div className="px-3 space-y-3">
                  <div className="w-2/3 h-5 bg-zinc-200/50 rounded-full"></div>
                  <div className="w-1/3 h-3 bg-zinc-200/50 rounded-full"></div>
                  <div className="grid grid-cols-2 gap-3 pt-3">
                    <div className="w-full h-3 bg-zinc-200/50 rounded-full"></div>
                    <div className="w-full h-3 bg-zinc-200/50 rounded-full"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-[24px] border border-[#ECE6DD] bg-white p-10 text-center">
            <AlertCircle className="mx-auto mb-3 size-8 text-[#B45309]" />
            <p className="text-[15px] font-semibold text-[#0D0B0E]">Couldn’t load designs</p>
            <p className="mt-2 text-[13px] text-[#65606B]">
              {error instanceof Error ? error.message : "Something went wrong."}
            </p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="rounded-[24px] border border-[#ECE6DD] bg-white p-10 text-center">
            <Sparkles className="mx-auto mb-3 size-8 text-[#D4A34A]" />
            <p className="text-[15px] font-semibold text-[#0D0B0E]">No drawings yet</p>
            <p className="mt-2 text-[13px] text-[#65606B] max-w-md mx-auto">
              Generate a plan in AI Studio and the drawings will show up here automatically.
            </p>
            <a
              href="/ai-planner"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#2B0A45] px-5 text-[13px] font-medium text-white"
            >
              Open AI Studio <ArrowRight className="size-4 text-[#D4A34A]" />
            </a>
          </div>
        ) : (
          <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDocuments.map((draw) => {
              const meta = drawingMetadata[draw.title.toLowerCase()] ?? {
                dwgId:
                  draw.source === "ai-planner"
                    ? `AI-${draw.id.slice(0, 10)}`
                    : `DWG-${draw.id.slice(0, 8)}`,
                rev: draw.version ?? (draw.source === "ai-planner" ? "AI" : "Rev 1.0"),
                appDate:
                  draw.source === "ai-planner"
                    ? formatDate(draw.createdAt)
                    : draw.status === "Approved"
                      ? "—"
                      : "Pending",
                reviewer: draw.source === "ai-planner" ? "AI Studio" : "Studio Axis",
                size: formatBytes(draw.bytes),
                pages: draw.fileType?.toUpperCase() || "—",
                sub: draw.description,
              };
              const thumb = thumbnailFor(draw);

              return (
                <div key={draw.id} className="group bg-white rounded-[28px] border border-[#ECE6DD] p-3 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_60px_rgba(43,10,69,0.08)] hover:border-[#D0C9D6] transition-all duration-500 ease-out flex flex-col hover:-translate-y-1">

                  {/* Media Header */}
                  <div className="relative w-full aspect-[16/9] rounded-[22px] overflow-hidden bg-zinc-100 mb-4 shadow-inner isolate">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={draw.title}
                        className={cn(
                          "w-full h-full transition-transform duration-[1200ms] ease-out group-hover:scale-105",
                          draw.source === "ai-planner" ? "object-contain bg-white p-2" : "object-cover"
                        )}
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-zinc-50 to-zinc-100">
                        <HardHat className="size-10 text-zinc-300 mb-2" />
                        <span className="text-xs text-zinc-400 font-medium">No preview</span>
                      </div>
                    )}

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 mix-blend-multiply opacity-50 group-hover:opacity-70 transition-opacity duration-500 pointer-events-none" />

                    {/* Status Badge */}
                    <div className="absolute top-4 right-4 z-10">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-full backdrop-blur-xl border shadow-sm transition-all duration-300 group-hover:scale-105",
                        draw.status === "Approved"
                          ? "bg-[#10B981]/15 border-[#10B981]/20 text-[#047857]"
                          : draw.status === "AI Generated"
                            ? "bg-[#2B0A45]/15 border-[#2B0A45]/20 text-[#2B0A45]"
                            : draw.status === "In Review"
                              ? "bg-[#F59E0B]/15 border-[#F59E0B]/20 text-[#B45309]"
                              : draw.fileType === "soon"
                                ? "bg-[#0D0B0E]/30 border-white/10 text-white"
                                : "bg-[#EF4444]/15 border-[#EF4444]/20 text-[#B91C1C]"
                      )}>
                        {draw.status === "Approved" && <CheckCircle2 className="size-3" />}
                        {draw.status === "AI Generated" && <Sparkles className="size-3" />}
                        {draw.status === "In Review" && <Clock className="size-3" />}
                        {draw.status === "Approved"
                          ? "Approved"
                          : draw.status === "AI Generated"
                            ? "AI Studio"
                            : draw.fileType === "soon"
                              ? "Coming Soon"
                              : draw.status || "In Review"}
                      </span>
                    </div>
                  </div>

                  {/* Information block */}
                  <div className="px-4 pb-2 flex-1 flex flex-col">
                    <h3 className="font-header text-[20px] leading-tight tracking-[-0.02em] text-[#0D0B0E] mb-1.5 group-hover:text-[#2B0A45] transition-colors">{draw.title}</h3>
                    <p className="text-[12px] text-[#65606B] font-medium mb-5">{meta.sub}</p>

                    <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-[12px] mb-6">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#A8A3AD]">ID</span>
                        <p className="font-mono font-medium text-[#0D0B0E] break-all">{meta.dwgId}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#A8A3AD]">Revision</span>
                        <p className="font-mono font-medium text-[#0D0B0E]">{meta.rev}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#A8A3AD]">Date</span>
                        <p className="font-mono font-medium text-[#0D0B0E]">{meta.appDate}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#A8A3AD]">
                          {draw.source === "ai-planner" ? "Source" : "Reviewer"}
                        </span>
                        <p className="font-medium text-[#0D0B0E]">{meta.reviewer}</p>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-auto pt-4 border-t border-[#ECE6DD] flex items-center justify-between">
                      {draw.fileUrl ? (
                        <a
                          href={draw.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-4 rounded-full bg-[#FCFAF6] hover:bg-[#F3EBE0] text-[#2B0A45] text-[12px] font-medium transition-colors flex items-center gap-1.5"
                        >
                          <Eye className="size-3.5" /> Preview
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="h-9 px-4 rounded-full bg-[#FCFAF6] text-[#A8A3AD] text-[12px] font-medium flex items-center gap-1.5 cursor-not-allowed"
                        >
                          <Eye className="size-3.5" /> Preview
                        </button>
                      )}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-2 group-hover:translate-y-0">
                        {draw.fileUrl ? (
                          <a
                            href={draw.fileUrl}
                            download
                            className="size-9 rounded-full bg-[#FCFAF6] hover:bg-[#F3EBE0] text-[#65606B] hover:text-[#0D0B0E] transition-colors flex items-center justify-center"
                            title="Download"
                          >
                            <Download className="size-3.5" />
                          </a>
                        ) : null}
                        {draw.source === "ai-planner" ? (
                          <a
                            href="/ai-planner"
                            className="size-9 rounded-full bg-[#FCFAF6] hover:bg-[#F3EBE0] text-[#65606B] hover:text-[#0D0B0E] transition-colors flex items-center justify-center"
                            title="Open AI Studio"
                          >
                            <Sparkles className="size-3.5" />
                          </a>
                        ) : null}
                      </div>
                    </div>

                    {/* On-demand drawings. Only on a floor plan: the overlays are
                        edits of it, so there is nothing to hang them off until it
                        exists. */}
                    {draw.source === "ai-planner" &&
                    draw.drawingType === "floor-plan" &&
                    draw.sessionId &&
                    draw.floor ? (
                      <DrawingAddRow
                        projectId={projectId}
                        sessionId={draw.sessionId}
                        floor={draw.floor}
                        existing={typesByFloor.get(draw.floor) ?? new Set()}
                        onGenerated={() => {
                          showToast(`New drawing added for ${draw.floor}.`);
                          queryClient.invalidateQueries({
                            queryKey: ["designs", projectId],
                          });
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ── 4. REVISION REQUEST MODULE ──────────────────────── */}
        <section id="revision-form-section" className="bg-white rounded-[32px] border border-[#ECE6DD] shadow-[0_8px_30px_rgba(0,0,0,0.02)] overflow-hidden mt-8">
          <div className="grid lg:grid-cols-5">
            {/* Left Column: Form */}
            <div className="lg:col-span-3 p-8 md:p-12">
              <div className="mb-10">
                <h2 className="font-header text-[32px] md:text-[40px] leading-tight tracking-[-0.03em] text-[#0D0B0E] mb-3">Request a Revision</h2>
                <p className="text-[14px] text-[#65606B]">Need changes? Submit a request and our architects will review it immediately.</p>
              </div>

              <form onSubmit={handleRevisionSubmit} className="space-y-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-[#8F8A94] mb-3">01 // Drawing Type</label>
                    <Select
                      options={drawingTypeOptions}
                      value={formData.drawingType}
                      onChange={(value) => setFormData({ ...formData, drawingType: value })}
                      aria-label="Drawing type"
                      buttonClassName="rounded-[16px] border-[#ECE6DD] bg-[#FCFAF6] h-14 px-5 text-[14px] text-[#0D0B0E] focus:border-[#2B0A45]/30 focus:ring-4 focus:ring-[#2B0A45]/5 hover:bg-white transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.15em] text-[#8F8A94] mb-3">02 // Detailed Description</label>
                    <textarea
                      className="w-full min-h-[120px] rounded-[16px] border border-[#ECE6DD] bg-[#FCFAF6] p-5 text-[14px] text-[#0D0B0E] outline-none focus:border-[#2B0A45]/30 focus:ring-4 focus:ring-[#2B0A45]/5 hover:bg-white transition-all placeholder:text-[#A8A3AD] resize-none"
                      onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                      placeholder="e.g. Master bedroom extended by 2ft on the north side. Update electrical conduit map accordingly."
                      value={formData.details}
                    />
                  </div>
                </div>

                <button
                  className="h-14 w-full rounded-[16px] bg-gradient-to-r from-[#2B0A45] to-[#401262] text-white text-[14px] font-medium transition-all flex items-center justify-center gap-2 shadow-[0_12px_30px_rgba(43,10,69,0.25)] hover:shadow-[0_16px_40px_rgba(43,10,69,0.35)] hover:-translate-y-1 relative overflow-hidden group"
                  disabled={revisionMutation.isPending}
                  type="submit"
                >
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  {revisionMutation.isPending ? (
                    <><Loader2 className="size-4 animate-spin text-[#D4A34A]" /> Processing...</>
                  ) : (
                    <>Submit Request <ArrowRight className="size-4 text-[#D4A34A] group-hover:translate-x-1 transition-transform" /></>
                  )}
                </button>
              </form>
            </div>

            {/* Right Column: Information Panel */}
            <div className="lg:col-span-2 bg-[#FCFAF6] border-l border-[#ECE6DD] p-8 md:p-12 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Sparkles className="size-32" />
              </div>

              <div className="space-y-10 relative z-10">
                <div>
                  <h3 className="font-header text-[24px] text-[#0D0B0E] mb-6">Revision Quota</h3>
                  <div className="bg-white rounded-[16px] border border-[#ECE6DD] p-6 shadow-sm">
                    <div className="flex justify-between items-end mb-4">
                      <div>
                        <p className="text-[36px] font-medium text-[#2B0A45] leading-none mb-1">{data?.revisions.remaining ?? 3}</p>
                        <p className="text-[12px] font-medium text-[#8F8A94]">Free Revisions Left</p>
                      </div>
                      <div className="size-12 rounded-full bg-[#D4A34A]/10 flex items-center justify-center">
                        <History className="size-5 text-[#D4A34A]" />
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#ECE6DD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#2B0A45] rounded-full" style={{ width: `${((data?.revisions.used ?? 0) / (data?.revisions.freeLimit ?? 3)) * 100}%` }} />
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="size-8 rounded-full bg-white border border-[#ECE6DD] shadow-sm flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="size-3.5 text-[#2B0A45]" />
                    </div>
                    <div>
                      <p className="text-[13px] font-medium text-[#0D0B0E] mb-0.5">Standard Turnaround</p>
                      <p className="text-[12px] text-[#8F8A94]">3-5 working days depending on complexity.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="size-8 rounded-full bg-white border border-[#ECE6DD] shadow-sm flex items-center justify-center shrink-0 mt-0.5">
                      <AlertCircle className="size-3.5 text-[#2B0A45]" />
                    </div>
                    <div>
                      <p className="text-[13px] font-medium text-[#0D0B0E] mb-0.5">Additional Revisions</p>
                      <p className="text-[12px] text-[#8F8A94]">Billed at ₹5,000 per drawing after free quota is exhausted.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 5. REVISION HISTORY TIMELINE ──────────────────────── */}
        <section className="mt-16">
          <div className="mb-8">
            <h2 className="font-header text-[28px] text-[#0D0B0E] tracking-[-0.02em]">Activity Timeline</h2>
          </div>

          <div className="bg-white rounded-[32px] border border-[#ECE6DD] p-8 shadow-sm">
            <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-px before:bg-gradient-to-b before:from-transparent before:via-[#ECE6DD] before:to-transparent">

              {/* Timeline Item 1 */}
              <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-[#10B981] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                  <Check className="size-4 text-white" />
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-[#FCFAF6] border border-[#ECE6DD] rounded-[20px] p-5 shadow-[0_2px_10px_rgba(0,0,0,0.01)] transition-transform hover:-translate-y-1">
                  <div className="flex justify-between items-start mb-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#047857] text-[9px] font-bold uppercase tracking-widest">Approved</span>
                    <time className="text-[11px] font-medium text-[#8F8A94]">Yesterday, 4:30 PM</time>
                  </div>
                  <h4 className="font-header text-[18px] text-[#0D0B0E] mb-1">Version 4.2 Approved</h4>
                  <p className="text-[13px] text-[#65606B]">Studio Axis approved the latest ground floor architectural plan.</p>
                </div>
              </div>

              {/* Timeline Item 2 */}
              <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-[#F59E0B] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                  <History className="size-4 text-white" />
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white border border-[#ECE6DD] rounded-[20px] p-5">
                  <div className="flex justify-between items-start mb-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#F59E0B]/15 text-[#B45309] text-[9px] font-bold uppercase tracking-widest">Requested</span>
                    <time className="text-[11px] font-medium text-[#8F8A94]">3 days ago</time>
                  </div>
                  <h4 className="font-header text-[18px] text-[#0D0B0E] mb-1">Changes Requested</h4>
                  <p className="text-[13px] text-[#65606B]">Requested expansion of master bedroom by 2ft.</p>
                </div>
              </div>

              {/* Timeline Item 3 */}
              <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-[#2B0A45] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                  <Upload className="size-4 text-white" />
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white border border-[#ECE6DD] rounded-[20px] p-5">
                  <div className="flex justify-between items-start mb-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#2B0A45]/10 text-[#2B0A45] text-[9px] font-bold uppercase tracking-widest">Uploaded</span>
                    <time className="text-[11px] font-medium text-[#8F8A94]">1 week ago</time>
                  </div>
                  <h4 className="font-header text-[18px] text-[#0D0B0E] mb-1">Version 4.0 Uploaded</h4>
                  <p className="text-[13px] text-[#65606B]">Initial draft uploaded by architect team.</p>
                </div>
              </div>

            </div>
          </div>
        </section>

      </div>
    </div>
    </PermissionGate>
  );
}

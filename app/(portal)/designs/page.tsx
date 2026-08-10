"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { KPICard } from "@/components/ui/kpi-card";
import { Tabs } from "@/components/ui/tabs";
import { ToolbarContainer, ToolbarActions, ToolbarSearch, ToolbarButton, PrimaryCTAButton, IconButton } from "@/components/ui/toolbar";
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
  Cloud,
  Maximize2
} from "lucide-react";
import DrawingAddRow from "@/features/ai-planner/components/drawing-add-row";
import DrawingDetailModal, {
  type DrawingDetail,
  type DrawingDetailGroup,
} from "@/features/ai-planner/components/drawing-detail-modal";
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

// Header stamp: "Today, 10:45 AM" while it's recent enough for that to mean
// something, then an absolute date. Returns null when there's no timestamp to
// show — the caller drops the field rather than inventing one.
function formatLastUpdated(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;

  const time = d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const dayDiff = Math.round(
    (midnight.getTime() - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000
  );

  if (dayDiff === 0) return `Today, ${time}`;
  if (dayDiff === 1) return `Yesterday, ${time}`;
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Long form for the detail modal, where the exact timestamp is useful.
function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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
  // Held by id, not by object, so the modal keeps showing fresh data after a
  // refetch (e.g. a new on-demand drawing invalidates the designs query).
  const [openDocId, setOpenDocId] = useState<string | null>(null);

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

  // Newest drawing timestamp = when this library last changed. Only AI rows
  // carry createdAt today, so a catalog-only project has none and the header
  // field is dropped instead of showing a made-up time.
  const lastUpdated = formatLastUpdated(
    documents.reduce<string | undefined>((newest, d) => {
      if (!d.createdAt) return newest;
      return !newest || d.createdAt > newest ? d.createdAt : newest;
    }, undefined)
  );

  // Resolved from the live list each render, so an invalidation refreshes the
  // open modal instead of pinning a stale snapshot.
  const openDoc = documents.find((d) => d.id === openDocId) ?? null;

  // Everything the card no longer shows, in three groups: what it is, where it
  // sits in the building, and the file itself. Catalog rows fall back to the
  // seeded metadata table; AI rows derive from the payload. Empty groups drop.
  const openDocGroups: DrawingDetailGroup[] = openDoc
    ? (() => {
        const seed = drawingMetadata[openDoc.title.toLowerCase()];
        const isAi = openDoc.source === "ai-planner";

        const identity: DrawingDetail[] = [
          {
            label: "Drawing ID",
            value:
              seed?.dwgId ??
              (isAi
                ? `AI-${openDoc.id.slice(0, 10)}`
                : `DWG-${openDoc.id.slice(0, 8)}`),
            mono: true,
          },
          {
            label: "Revision",
            value: seed?.rev ?? openDoc.version ?? (isAi ? "AI" : "Rev 1.0"),
            mono: true,
          },
          {
            label: isAi ? "Source" : "Reviewer",
            value: seed?.reviewer ?? (isAi ? "AI Studio" : "Studio Axis"),
          },
          {
            label: "Status",
            value:
              openDoc.status === "AI Generated"
                ? "AI Studio"
                : openDoc.fileType === "soon"
                  ? "Coming Soon"
                  : openDoc.status || "In Review",
          },
        ];

        const placement: DrawingDetail[] = [];
        if (openDoc.floor) placement.push({ label: "Floor", value: openDoc.floor });
        if (openDoc.drawingType)
          placement.push({
            label: "Drawing type",
            // Payload sends kebab-case ("floor-plan"); read it as prose.
            value:
              openDoc.drawingType.charAt(0).toUpperCase() +
              openDoc.drawingType.slice(1).replace(/-/g, " "),
          });
        placement.push({ label: "Category", value: categoryFor(openDoc) });

        const file: DrawingDetail[] = [
          {
            label: isAi ? "Generated" : "Approval date",
            value: isAi
              ? formatDateTime(openDoc.createdAt)
              : (seed?.appDate ??
                (openDoc.status === "Approved" ? "—" : "Pending")),
          },
          {
            label: "Format",
            value: seed?.pages ?? (openDoc.fileType?.toUpperCase() || "—"),
          },
          { label: "Size", value: seed?.size ?? formatBytes(openDoc.bytes) },
        ];

        return [
          { title: "Identification", rows: identity },
          { title: "Placement", rows: placement },
          { title: "File", rows: file },
        ].filter((g) => g.rows.length > 0);
      })()
    : [];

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
      <div className="min-h-screen bg-[#FCFAF6] p-4 md:p-8 space-y-8 font-sans text-[#0D0B0E] selection:bg-[#2B0A45] selection:text-[#D4A34A] rounded-[24px] border border-[#ECE6DD] relative overflow-hidden z-0 shadow-sm">

        {/* TOAST */}
        {toastText && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 bg-[#111111]/90 backdrop-blur-xl text-white px-5 py-3.5 rounded-full border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.15)] animate-fadeInUp select-none font-sans">
            <CheckCircle2 className="size-4 text-[#D4A34A]" />
            <span className="text-[13px] font-medium leading-tight">{toastText}</span>
          </div>
        )}

        <PageHeader
          title="Design Library"
          metadata={
            <>
              <PageHeaderMeta label="Project Name" value={projectName} />
              <PageHeaderMeta label="Client" value={clientName} icon={User} />
              <PageHeaderMeta label="Location" value={projectLocation} icon={MapPin} />
              {/* Dropped entirely when nothing in the payload dates the library —
                  a placeholder time here reads as fact. */}
              {isLoading ? (
                <PageHeaderMeta label="Last Updated" value="…" />
              ) : lastUpdated ? (
                <PageHeaderMeta
                  label="Last Updated"
                  value={<><Clock className="size-3.5 text-[#8F8A94] inline mr-1" />{lastUpdated}</>}
                />
              ) : null}
            </>
          }
          kpis={
            <>
              <KPICard label="Drawings" value={isLoading ? "…" : String(documents.length)} icon={ClipboardList} />
              <KPICard label="AI Studio" value={isLoading ? "…" : String(aiCount)} icon={Sparkles} />
              <KPICard label="Approved" value={isLoading ? "…" : String(approvedCount)} icon={ShieldCheck} />
              <KPICard label="Revisions left" value={isLoading ? "…" : String(data?.revisions.remaining ?? "—")} icon={History} />
            </>
          }
        />

        {/* ── 2. SEGMENTED CONTROLS & TOOLBAR ──────────────────────── */}
        <div className="space-y-6 pt-2">

          {/* Segmented Controls */}
          <Tabs
            tabs={categories.map(cat => ({
              id: cat,
              label: cat,
              icon: categoryIcons[cat],
            }))}
            activeTab={activeCategory}
            onChange={setActiveCategory}
          />

          {/* Search & Actions */}


          <ToolbarContainer>

            {/* Search */}
            <ToolbarSearch
              placeholder="Search drawings by ID, title, or reviewer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              shortcut="⌘ K"
            />

            {/* Actions */}
            <ToolbarActions>
              <ToolbarButton icon={SlidersHorizontal}>
                Filter
              </ToolbarButton>
              <ToolbarButton icon={ArrowUpDown}>
                Sort
              </ToolbarButton>
              <IconButton icon={LayoutGrid} />
              <ToolbarButton icon={Download}>
                Download All
              </ToolbarButton>

              <PrimaryCTAButton
                onClick={() => document.getElementById("revision-form-section")?.scrollIntoView({ behavior: "smooth" })}
                icon={Upload}
              >
                Upload Revision
              </PrimaryCTAButton>
            </ToolbarActions>
          </ToolbarContainer>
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
              className="group mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#2B0A45] px-5 text-[13px] font-medium text-white hover:text-white hover:bg-[#1E0632] transition-colors"
            >
              <span className="text-white">Open AI Studio</span> <ArrowRight className="size-4 text-white group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
        ) : (
          <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDocuments.map((draw) => {
              // Cards carry the description only now — ID, revision, date and
              // source all moved into the detail modal.
              const subtitle =
                drawingMetadata[draw.title.toLowerCase()]?.sub ?? draw.description;
              const thumb = thumbnailFor(draw);

              return (
                <div key={draw.id} className="group bg-white rounded-[28px] border border-[#ECE6DD] p-3 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_60px_rgba(43,10,69,0.08)] hover:border-[#D0C9D6] transition-all duration-500 ease-out flex flex-col hover:-translate-y-1">

                  {/* Media Header. Opens the detail modal — a button, not a
                      card-wide handler, so the footer links stay their own
                      targets and keyboard order stays sane. */}
                  <button
                    type="button"
                    onClick={() => setOpenDocId(draw.id)}
                    aria-label={`View full details for ${draw.title}`}
                    className="relative w-full aspect-[16/9] rounded-[22px] overflow-hidden bg-zinc-100 mb-4 shadow-inner isolate block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0A45]"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        // Empty alt: the button already has an aria-label, and a
                        // failed load would otherwise sprawl the title across the
                        // tile as broken-image text. Swap in the placeholder.
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                          if (fb) fb.style.display = "flex";
                        }}
                        className={cn(
                          "w-full h-full transition-transform duration-[1200ms] ease-out group-hover:scale-105",
                          draw.source === "ai-planner" ? "object-contain bg-white p-2" : "object-cover"
                        )}
                      />
                    ) : null}
                    {thumb ? (
                      <div
                        style={{ display: "none" }}
                        className="absolute inset-0 flex-col items-center justify-center p-4 bg-gradient-to-br from-zinc-50 to-zinc-100"
                      >
                        <HardHat className="size-10 text-zinc-300 mb-2" />
                        <span className="text-xs text-zinc-400 font-medium">Preview unavailable</span>
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-zinc-50 to-zinc-100">
                        <HardHat className="size-10 text-zinc-300 mb-2" />
                        <span className="text-xs text-zinc-400 font-medium">No preview</span>
                      </div>
                    )}

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 mix-blend-multiply opacity-50 group-hover:opacity-70 transition-opacity duration-500 pointer-events-none" />

                    {/* No status badge — status reads from the detail modal. */}

                    {/* Hover affordance for the detail modal. Chip sits in the
                        top-right corner so it never covers the drawing itself. */}
                    <span className="absolute inset-0 z-[5] flex items-start justify-end p-3 bg-[#2B0A45]/0 opacity-0 transition-all duration-300 group-hover:bg-[#2B0A45]/[0.14] group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#2B0A45] shadow-[0_6px_18px_rgba(0,0,0,0.12)] backdrop-blur-xl">
                        <Maximize2 className="size-3 shrink-0" /> View details
                      </span>
                    </span>
                  </button>

                  {/* Information block */}
                  <div className="px-4 pb-2 flex-1 flex flex-col">
                    <button
                      type="button"
                      onClick={() => setOpenDocId(draw.id)}
                      className="text-left cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0A45]"
                    >
                      <h3 className="font-header text-[20px] leading-tight tracking-[-0.02em] text-[#0D0B0E] mb-1.5 group-hover:text-[#2B0A45] transition-colors">{draw.title}</h3>
                    </button>
                    {/* line-clamp + min-h keeps footers aligned across the row
                        whether a description runs one line or three. */}
                    <p className="text-[12px] text-[#65606B] font-medium leading-snug mb-4 line-clamp-2 min-h-[2.4em]">{subtitle}</p>

                    {/* Footer Actions. Equal-width columns — basis-0 so the
                        differing label widths don't skew the split. */}
                    <div className="mt-auto pt-4 border-t border-[#ECE6DD] flex items-center gap-2">
                      {draw.fileUrl ? (
                        <a
                          href={draw.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 flex-1 basis-0 rounded-full bg-[#2B0A45] hover:bg-[#1E0632] text-white text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(43,10,69,0.18)]"
                        >
                          <Eye className="size-3.5 shrink-0 text-white" />
                          <span className="text-white">Preview</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="h-9 flex-1 basis-0 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] text-[#A8A3AD] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Eye className="size-3.5 shrink-0" /> Preview
                        </button>
                      )}
                      {draw.fileUrl ? (
                        <a
                          href={draw.fileUrl}
                          download
                          className="h-9 flex-1 basis-0 rounded-full border border-[#ECE6DD] bg-white hover:border-[#2B0A45]/25 hover:bg-[#FCFAF6] text-[#65606B] hover:text-[#2B0A45] text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5"
                          title="Download"
                        >
                          <Download className="size-3.5 shrink-0" /> Save
                        </a>
                      ) : null}
                      {draw.source === "ai-planner" ? (
                        <a
                          href="/ai-planner"
                          className="h-9 flex-1 basis-0 rounded-full border border-[#ECE6DD] bg-white hover:border-[#2B0A45]/25 hover:bg-[#2B0A45]/[0.04] text-[#65606B] hover:text-[#2B0A45] text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5"
                          title="Open AI Studio"
                        >
                          <Sparkles className="size-3.5 shrink-0" /> Studio
                        </a>
                      ) : null}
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

        {/* ── DRAWING DETAIL MODAL ──────────────────────── */}
        {openDoc ? (
          <DrawingDetailModal
            title={openDoc.title}
            subtitle={
              drawingMetadata[openDoc.title.toLowerCase()]?.sub ??
              openDoc.description
            }
            thumb={thumbnailFor(openDoc)}
            fileUrl={openDoc.fileUrl}
            isAiPlanner={openDoc.source === "ai-planner"}
            groups={openDocGroups}
            onClose={() => setOpenDocId(null)}
          />
        ) : null}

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


      </div>
    </PermissionGate>
  );
}

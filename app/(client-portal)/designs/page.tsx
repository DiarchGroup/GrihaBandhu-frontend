"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { formatLastUpdated, newestTimestamp } from "@/lib/format-timestamp";
import { HeroStat } from "@/app/(client-portal)/dashboard/_components/detail/shared";
import { Tabs } from "@/components/ui/tabs";
import {
  ToolbarContainer,
  ToolbarActions,
  ToolbarSearch,
  ToolbarButton,
  PrimaryCTAButton,
} from "@/components/ui/toolbar";
import { fetchCurrentUser } from "@/lib/me";
import { useProjectAccess } from "@/lib/client/project-access-context";
import {
  fetchProjectResource,
  isForbidden,
  writeProjectResource,
} from "@/lib/client/project-data";

import PermissionGate from "@/components/dashboard/PermissionGate";
import {
  SlidersHorizontal,
  ArrowUpDown,
  Check,
  Compass,
  Building2,
  Download,
  Eye,
  Box,
  Clock,
  User,
  HardHat,
  Loader2,
  Layers,
  Zap,
  Droplets,
  ArrowRight,
  History,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Maximize2,
  Briefcase,
} from "lucide-react";
import RevisionRequests from "@/features/designs/revision-requests";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import DrawingAddRow from "@/features/ai-planner/components/drawing-add-row";
import DrawingDetailModal from "@/features/ai-planner/components/drawing-detail-modal";
import { recordedDrawingDetails } from "@/features/designs/document-details";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Dark overrides for the shared toolbar primitives and form fields, which ship
// light-only and are used by other pages — restyled here rather than forked.
// Borderless, fully-rounded pills sitting straight on the page ground.
const darkField =
  "h-12 pl-12 pr-4 rounded-full bg-[#141414] border-transparent text-[14px] font-normal text-white " +
  "placeholder:text-white/45 shadow-none hover:shadow-none hover:border-transparent " +
  "focus:border-transparent focus:ring-1 focus:ring-[#C9A24D]/40";

const darkButton =
  "h-12 px-5 rounded-full bg-[#141414] border-transparent text-[14px] font-medium text-white " +
  "shadow-none hover:shadow-none hover:bg-[#1C1B19] hover:border-transparent hover:text-white " +
  "hover:translate-y-0 active:bg-[#241E12] active:text-white active:border-transparent " +
  "active:shadow-none [&_svg]:size-4 [&_svg]:stroke-[1.75] [&_svg]:text-white " +
  "group-active:[&_svg]:text-white";

const darkCta =
  "h-12 px-5 rounded-full text-[14px] font-medium text-white shadow-none hover:shadow-none " +
  "hover:translate-y-0 bg-[linear-gradient(100deg,#E3B25C_0%,#D7A44F_45%,#C08A33_100%)] " +
  "hover:brightness-105 [&_svg]:size-4 [&_svg]:stroke-[1.75] [&_svg]:text-white";

type MenuItem = {
  value: string;
  label: string;
  icon?: React.ElementType;
  count?: number;
};

// Shared popover for the toolbar's Filter and Sort controls: closes on outside
// click, Escape and Tab, and navigates with the arrow keys. Both menus use it so
// they behave identically.
function ToolbarMenu({
  label,
  srLabel,
  icon,
  items,
  value,
  onChange,
  width = "min-w-[220px]",
}: {
  label: string;
  srLabel: string;
  icon: React.ElementType;
  items: MenuItem[];
  value: string;
  onChange: (v: string) => void;
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const values = useMemo(() => items.map((i) => i.value), [items]);
  // Portalling needs the document, so the menu only renders after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Viewport coords of the trigger. The menu is portalled to <body> to escape
  // ToolbarActions' overflow-x-auto, which would otherwise clip it, so it can't
  // position itself relative to the trigger with CSS alone.
  const [rect, setRect] = useState<{ top: number; centerX: number } | null>(
    null,
  );

  const syncRect = () => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    // Centred on the trigger. The menu is portalled to <body>, so this is a
    // viewport coordinate; translateX(-50%) does the actual centring, which keeps
    // it correct whatever the menu's width turns out to be.
    setRect({ top: r.bottom + 8, centerX: r.left + r.width / 2 });
  };

  useEffect(() => {
    if (!open) return;
    // The trigger moves when the page scrolls or the toolbar reflows, so the
    // menu follows it. capture:true catches scrolls on the toolbar itself.
    syncRect();
    const onScroll = () => syncRect();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // The menu is portalled outside rootRef, so it needs its own hit test —
    // without it, clicking an option would count as an outside click.
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) setActiveIndex(Math.max(0, values.indexOf(value)));
  }, [open, value, values]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.min(i + 1, items.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open && items[activeIndex] && items[activeIndex].count !== 0) {
          pick(items[activeIndex].value);
        } else if (!open) setOpen(true);
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  const Trigger = icon;
  return (
    <div ref={rootRef} className="relative shrink-0">
      <ToolbarButton
        icon={Trigger}
        className={cn(darkButton, "px-9")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${srLabel}: ${items.find((i) => i.value === value)?.label ?? label}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
      >
        {label}
      </ToolbarButton>

      {open &&
        mounted &&
        rect &&
        createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            aria-label={srLabel}
            style={{
              top: rect.top,
              left: rect.centerX,
              transform: "translateX(-50%)",
            }}
            className={cn(
              "fixed z-[9999] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]",
              width,
            )}
          >
            {items.map((item, i) => {
              const active = item.value === value;
              const Icon = item.icon;
              // A pinned row holds its place at zero, but selecting it would only
              // empty the grid — so it reads as unavailable and doesn't respond.
              const empty = item.count === 0;
              return (
                <li
                  key={item.value || "__all"}
                  role="option"
                  aria-selected={active}
                  aria-disabled={empty || undefined}
                  onMouseEnter={() => !empty && setActiveIndex(i)}
                  onClick={() => !empty && pick(item.value)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors",
                    empty
                      ? "cursor-not-allowed text-white/25"
                      : cn(
                          "cursor-pointer",
                          active
                            ? "text-[#C9A24D]"
                            : item.value === ""
                              ? "text-white/50"
                              : "text-white/80",
                          i === activeIndex && "bg-white/[0.07]",
                        ),
                  )}
                >
                  {Icon && (
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-lg border",
                        active
                          ? "border-[#C9A24D]/40 bg-[#C9A24D]/10 text-[#C9A24D]"
                          : "border-white/[0.09] bg-white/[0.04] text-white/60",
                      )}
                    >
                      <Icon className="size-3" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.count !== undefined && (
                    <span
                      className={cn(
                        "shrink-0 text-[11px] tabular-nums",
                        empty ? "text-white/25" : "font-mono text-white/35",
                      )}
                    >
                      {empty ? "None" : item.count}
                    </span>
                  )}
                  {active && (
                    <Check
                      className="size-3.5 shrink-0 text-[#C9A24D]"
                      strokeWidth={2.5}
                    />
                  )}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}

const drawingTypeOptions: SelectOption[] = [
  { value: "2D floor plan", label: "2D floor plan" },
  { value: "3D elevation", label: "3D elevation" },
  { value: "Electrical layout", label: "Electrical layout" },
  { value: "Plumbing layout", label: "Plumbing layout" },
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
  const rev = (body?.revisions ?? body?.revisionQuota ?? {}) as Record<
    string,
    unknown
  >;

  const quota = {
    freeLimit: rev.freeLimit ?? rev.free_limit,
    used: rev.used,
    remaining: rev.remaining,
  };
  if (
    ![quota.freeLimit, quota.used, quota.remaining].every(
      (value) =>
        typeof value === "number" && Number.isSafeInteger(value) && value >= 0,
    ) ||
    quota.freeLimit === 0
  ) {
    throw new Error(
      "Revision quota is unavailable. Please refresh before submitting a request.",
    );
  }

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
      freeLimit: quota.freeLimit as number,
      used: quota.used as number,
      remaining: quota.remaining as number,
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
  if (
    doc.fileUrl &&
    (doc.source === "ai-planner" || doc.fileUrl.startsWith("/api/"))
  ) {
    return doc.fileUrl;
  }
  if (doc.fileUrl && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(doc.fileUrl)) {
    return doc.fileUrl;
  }
  const key = `${doc.title} ${doc.drawingType ?? ""}`.toLowerCase();
  if (key.includes("vastu")) return "/images/vastu_plan.webp";
  if (key.includes("electric")) return "/images/electrical_layout.webp";
  if (key.includes("plumb")) return "/images/plumbing_layout.webp";
  if (key.includes("walkthrough")) return "/images/walkthrough_preview.webp";
  if (key.includes("elevation") || key.includes("render"))
    return "/images/villa_render.webp";
  if (key.includes("floor") || key.includes("2d"))
    return "/images/floor_plan.webp";
  return designImageUrls[doc.title.toLowerCase()] ?? "/images/floor_plan.webp";
}

// Drawing types the toolbar filters on — the four the AI planner offers per floor,
// plus the floor plan itself. Matched on text because catalog rows carry no type
// field. ORDER MATTERS: the first match wins, so specific disciplines are tested
// before the generic floor-plan catch-all ("Electrical Layout" must not land under
// Floor plan's `layout`).
const DRAWING_TYPE_FILTERS: {
  label: string;
  icon: React.ElementType;
  test: RegExp;
}[] = [
  { label: "Electrical", icon: Zap, test: /electric|circuit|wiring/i },
  { label: "Plumbing", icon: Droplets, test: /plumb|drain|water\s*supply/i },
  { label: "Vastu", icon: Compass, test: /vastu/i },
  {
    label: "Elevation",
    icon: Building2,
    test: /elevation|fa(c|\u00e7)ade|walkthrough|render|3d/i,
  },
  { label: "Floor plan", icon: Layers, test: /floor\s*plan|layout|plan\b|2d/i },
];

// Menu order, which is NOT the match order above: Floor plan is the broadest
// category so it reads first, but it must still be TESTED last or its
// `layout|plan` pattern swallows "Electrical Layout".
const TYPE_MENU_ORDER = [
  "Floor plan",
  "Electrical",
  "Plumbing",
  "Vastu",
  "Elevation",
];

// Always listed, even at zero. Floor plans are the spine of the drawing set, so
// the row holds its place rather than vanishing and reshuffling the menu.
const PINNED_TYPE = "Floor plan";

// Which type a document belongs to, or null when nothing matches. drawingType is
// folded in first: it's the explicit field when the API sends one.
function drawingTypeOf(doc: DesignDocument): string | null {
  const hay = `${doc.drawingType ?? ""} ${doc.title}`;
  for (const f of DRAWING_TYPE_FILTERS) {
    if (f.test.test(hay)) return f.label;
  }
  return null;
}

// "" is the untouched default: floor plans lead the grid. Choosing an order takes
// over completely and sorts every card by title, floor plans included.
type SortOrder = "" | "az" | "za";

const SORT_LABELS: Record<Exclude<SortOrder, "">, string> = {
  az: "A to Z",
  za: "Z to A",
};

// Discipline of a drawing, whatever produced it. AI-planner output is classified
// on the same terms as a catalogue drawing — an AI electrical layout belongs under
// Electrical, not hidden in a separate bucket. "AI Studio" is handled as a source
// filter (see matchesCategory), so those drawings stay reachable both ways.
function categoryFor(doc: DesignDocument): string {
  const t = `${doc.title} ${doc.drawingType ?? ""}`.toLowerCase();
  if (/vastu/.test(t)) return "Vastu";
  if (/electric/.test(t)) return "Electrical";
  if (/plumb/.test(t)) return "Plumbing";
  // Elevations, 3D renders and façade drawings
  if (
    /elevation|fa(c|ç)ade|section|render|walkthrough|3d|struct|column|beam|slab/.test(
      t,
    )
  )
    return "Elevation";
  // Floor plans, and anything unrecognised, are Floor — the general drawing set.
  return "Floor";
}

// "AI Studio" cuts across the disciplines rather than sitting beside them: it asks
// "what did the planner make?", which every other tab answers with "what is it?".
function matchesCategory(doc: DesignDocument, category: string): boolean {
  if (category === "All") return true;
  if (category === "AI Studio") return doc.source === "ai-planner";
  return categoryFor(doc) === category;
}

const categoryIcons: Record<string, React.ElementType> = {
  "AI Studio": Sparkles,
  Floor: Box,
  Elevation: Building2,
  Electrical: Zap,
  Plumbing: Droplets,
  Vastu: Compass,
};

export default function DesignsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    drawingType: "2D floor plan",
    details: "",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("AI Studio");
  // Filter and sort are independent and both always apply: "" means no type
  // filter, and the order applies to whatever survives filtering.
  const [typeFilter, setTypeFilter] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("");
  // Held by id, not by object, so the modal keeps showing fresh data after a
  // refetch (e.g. a new on-demand drawing invalidates the designs query).
  const [openDocId, setOpenDocId] = useState<string | null>(null);

  const { projectId, access } = useProjectAccess();
  const canRequestRevision = hasPermission(
    access,
    PERMISSIONS.drawingRequestRevision,
  );
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const rawProjectName =
    project && !isForbidden(project)
      ? (project.project?.projectName ??
        project.project?.project_name ??
        project.project?.name ??
        project.projectName ??
        project.project_name ??
        project.name ??
        "Loading...")
      : "Loading...";
  const projectName =
    rawProjectName && rawProjectName !== "Loading..."
      ? rawProjectName.trim().charAt(0).toUpperCase() +
        rawProjectName.trim().slice(1)
      : rawProjectName;
  const rawClientName =
    project && !isForbidden(project)
      ? (project.project?.customerName ??
        project.project?.customer_name ??
        project.project?.customer ??
        project.customerName ??
        project.customer_name ??
        project.customer ??
        "Loading...")
      : "Loading...";
  const clientName =
    rawClientName && rawClientName !== "Loading..."
      ? rawClientName.trim().charAt(0).toUpperCase() +
        rawClientName.trim().slice(1)
      : rawClientName;
  const projectLocation =
    project && !isForbidden(project)
      ? (project.project?.location ?? project.location ?? "Loading...")
      : "Loading...";
  // The project record itself, for its own last-updated stamp.
  const projectRoot =
    project && !isForbidden(project)
      ? ((project as any).project ?? project)
      : null;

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
  const { data: user } = useQuery({
    queryKey: ["currentUser"],
    queryFn: fetchCurrentUser,
  });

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

  // Newest of the drawing timestamps and the project record's own stamp. Only
  // AI rows carry createdAt, so a catalog-only project falls back to the
  // project stamp; with neither, the header field is dropped rather than
  // showing a made-up time.
  const lastUpdated = formatLastUpdated(
    newestTimestamp(
      projectRoot?.lastUpdatedAt ??
        projectRoot?.last_updated_at ??
        projectRoot?.updated_at,
      ...documents.map((d) => d.createdAt),
    ),
  );

  // Resolved from the live list each render, so an invalidation refreshes the
  // open modal instead of pinning a stale snapshot.
  const openDoc = documents.find((d) => d.id === openDocId) ?? null;

  // Use only recorded artifact metadata; missing review/file facts stay unknown.
  const openDocGroups = openDoc
    ? recordedDrawingDetails(openDoc, categoryFor(openDoc))
    : [];

  // Type options, with a live count, limited to types some drawing actually
  // matches — an option that would return nothing is never offered.
  const typeOptions = useMemo(
    () =>
      DRAWING_TYPE_FILTERS.map((f) => ({
        value: f.label,
        label: f.label,
        icon: f.icon,
        count: documents.filter((d) => drawingTypeOf(d) === f.label).length,
      }))
        // An empty type is dropped so the menu never offers a choice that returns
        // nothing — except the pinned one, which always holds its row.
        .filter((o) => o.count > 0 || o.label === PINNED_TYPE)
        // Display order, independent of the match precedence above.
        .sort(
          (a, b) =>
            TYPE_MENU_ORDER.indexOf(a.label) - TYPE_MENU_ORDER.indexOf(b.label),
        ),
    [documents],
  );

  // Clear a filter whose type is no longer present (project switch, refetch), so
  // the grid can't strand itself empty with no matching option to undo it.
  useEffect(() => {
    if (typeFilter && !typeOptions.some((o) => o.value === typeFilter))
      setTypeFilter("");
  }, [typeOptions, typeFilter]);

  // Category tab, type filter and search all narrow; the sort then orders what's
  // left. Every control composes — choosing one, some or all of them stacks.
  const filteredDocuments = useMemo(() => {
    const matched = documents.filter((draw) => {
      if (!matchesCategory(draw, activeCategory)) return false;
      if (typeFilter && drawingTypeOf(draw) !== typeFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        draw.title.toLowerCase().includes(q) ||
        draw.description.toLowerCase().includes(q) ||
        (draw.floor?.toLowerCase().includes(q) ?? false) ||
        (draw.drawingType?.toLowerCase().includes(q) ?? false)
      );
    });

    // Titles sort with numeric collation so "Floor 2" precedes "Floor 10", and
    // base sensitivity so a lowercase title doesn't land after Z. Copied first:
    // Array.sort mutates, and `documents` backs the counts computed elsewhere.
    const byTitle = (a: DesignDocument, b: DesignDocument) => {
      const cmp = a.title.localeCompare(b.title, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      return sortOrder === "za" ? -cmp : cmp;
    };

    // An explicit sort takes over: every card orders by title alone, floor plans
    // included. Nothing is pinned, so the chosen direction is what you see.
    if (sortOrder) return [...matched].sort(byTitle);

    // Untouched default — floor plans lead, since they're the drawing everything
    // else annotates. Each group is alphabetical.
    const isFloorPlan = (d: DesignDocument) => drawingTypeOf(d) === PINNED_TYPE;
    return [
      ...matched.filter(isFloorPlan).sort(byTitle),
      ...matched.filter((d) => !isFloorPlan(d)).sort(byTitle),
    ];
  }, [documents, activeCategory, typeFilter, searchQuery, sortOrder]);

  const revisionRequestKey = useRef<string | null>(null);
  const revisionMutation = useMutation({
    mutationFn: (input: {
      drawingType: string;
      details: string;
      requestKey: string;
    }) => writeProjectResource(projectId, "designs/revisions", input),
    onSuccess: () => {
      revisionRequestKey.current = null;
      showToast(
        "Revision request submitted. Track status and architect feedback in Revision requests.",
      );
      setFormData({ drawingType: "2D floor plan", details: "" });
      queryClient.invalidateQueries({ queryKey: ["designs", projectId] });
      queryClient.invalidateQueries({
        queryKey: ["design-revisions", projectId],
      });
    },
    onError: (err) =>
      showToast(
        err instanceof Error ? err.message : "Unable to submit revision.",
      ),
  });

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !canRequestRevision ||
      !data ||
      data.revisions.remaining <= 0 ||
      isError
    )
      return;
    if (formData.details.trim().length < 3) {
      showToast("Please enter at least 3 characters describing the changes.");
      return;
    }
    revisionRequestKey.current ??= crypto.randomUUID();
    revisionMutation.mutate({
      ...formData,
      details: formData.details.trim(),
      requestKey: revisionRequestKey.current,
    });
  };

  const categories = [
    "AI Studio",
    "Floor",
    "Elevation",
    "Electrical",
    "Plumbing",
    "Vastu",
  ];

  return (
    <PermissionGate permission={PERMISSIONS.drawingView} title="Designs">
      {/* Negative margins cancel the portal layout's gutter so the dark surface
          runs edge to edge under the navbar, matching the owner dashboard. */}
      <div className="-mx-4 -mt-6 -mb-12 min-h-screen sm:-mx-8 bg-black p-3 sm:p-5 space-y-5 sm:space-y-8 font-sans text-white selection:bg-[#C9A24D] selection:text-black relative z-0">
        {/* TOAST */}
        {toastText && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-2rem)] max-w-lg flex items-center gap-3 bg-[#121214]/95 backdrop-blur-xl text-white px-5 py-3.5 rounded-2xl sm:rounded-full border border-[#C9923B]/50 shadow-[0_20px_40px_rgba(0,0,0,0.55)] animate-fadeInUp select-none font-sans"
          >
            <CheckCircle2 className="size-4 text-[#C9A24D]" />
            <span className="text-[13px] font-medium leading-tight">
              {toastText}
            </span>
          </div>
        )}

        {/* One constrained column so the hero, tabs and grid share an edge. */}
        <div className="max-w-[1400px] mx-auto w-full space-y-5 sm:space-y-8">
          {/* Hero: gold-bordered panel wrapping the title + KPI row only. */}
          <div className="relative rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
            <PageHeader
              dark
              className="pb-0 mb-0 border-b-0"
              title="Design Library"
              metadata={
                <>
                  <PageHeaderMeta
                    dark
                    label="Project Name"
                    value={<span className="capitalize">{projectName}</span>}
                    icon={Briefcase}
                    labelIcon
                  />
                  <PageHeaderMeta
                    dark
                    label="Client"
                    value={clientName}
                    icon={User}
                    labelIcon
                  />
                  <PageHeaderMeta
                    dark
                    label="Location"
                    value={projectLocation}
                    icon={MapPin}
                    labelIcon
                  />
                  {/* Dropped entirely when nothing in the payload dates the library —
                    a placeholder time here reads as fact. */}
                  {isLoading ? (
                    <PageHeaderMeta
                      dark
                      label="Last Updated"
                      value="…"
                      icon={Clock}
                      labelIcon
                    />
                  ) : lastUpdated ? (
                    <PageHeaderMeta
                      dark
                      label="Last Updated"
                      value={lastUpdated}
                      icon={Clock}
                      labelIcon
                    />
                  ) : null}
                </>
              }
              kpis={
                <>
                  <HeroStat
                    label="Drawings"
                    value={isLoading ? "…" : String(documents.length)}
                    image="/customer/elevation-model.webp"
                  />
                  <HeroStat
                    label="AI Studio"
                    value={isLoading ? "…" : String(aiCount)}
                    image="/customer/ai-studio-mesh.webp"
                    imageClassName="scale-[1.18]"
                  />
                  <HeroStat
                    label="Approved"
                    value={isLoading ? "…" : String(approvedCount)}
                    image="/customer/approved-documents.webp"
                  />
                  <HeroStat
                    label="Revisions left"
                    value={
                      isLoading ? "…" : String(data?.revisions.remaining ?? "-")
                    }
                    image="/customer/checklist-sheet.webp"
                  />
                </>
              }
            />
          </div>

          {/* ── 2. SEGMENTED CONTROLS & TOOLBAR ──────────────────────── */}
          <div className="space-y-6">
            {/* Segmented Controls */}
            <Tabs
              dark
              tabs={categories.map((cat) => ({
                id: cat,
                label: cat,
                icon: categoryIcons[cat],
              }))}
              activeTab={activeCategory}
              onChange={setActiveCategory}
            />

            {/* Search & Actions. Borderless pills on the page ground — the shared
              toolbar primitives are light-only, so the dark skin is passed in. */}
            <ToolbarContainer className="gap-3">
              <ToolbarSearch
                placeholder="Search drawing by ID, Title, or reviewer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                // The magnifier's colour/size are baked into the shared component,
                // so they're overridden from the container.
                containerClassName="lg:max-w-none lg:flex-1 [&>svg]:size-4 [&>svg]:text-white/45 [&>svg]:left-5"
                className={darkField}
              />

              <ToolbarActions className="lg:w-auto gap-3">
                <ToolbarMenu
                  label="Filter"
                  srLabel="Filter by drawing type"
                  icon={SlidersHorizontal}
                  value={typeFilter}
                  onChange={setTypeFilter}
                  items={[
                    {
                      value: "",
                      label: "All drawings",
                      icon: Layers,
                      count: documents.length,
                    },
                    ...typeOptions,
                  ]}
                />
                <ToolbarMenu
                  label="Sort"
                  srLabel="Sort drawings"
                  icon={ArrowUpDown}
                  value={sortOrder}
                  onChange={(v) => setSortOrder(v as SortOrder)}
                  width="min-w-[190px]"
                  items={[
                    { value: "", label: "Default" },
                    { value: "az", label: SORT_LABELS.az },
                    { value: "za", label: SORT_LABELS.za },
                  ]}
                />
                <ToolbarButton icon={Download} className={darkButton}>
                  Download all
                </ToolbarButton>

                {canRequestRevision && (
                  <PrimaryCTAButton
                    onClick={() =>
                      document
                        .getElementById("revision-form-section")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                    icon={ArrowRight}
                    className={darkCta}
                  >
                    Request revision
                  </PrimaryCTAButton>
                )}
              </ToolbarActions>
            </ToolbarContainer>
          </div>

          {/* ── 3. DRAWINGS GRID (Apple-inspired Cards) ──────────────────────── */}
          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-[#121214] rounded-[24px] border border-[#C9923B]/30 p-3 h-[380px] animate-pulse"
                >
                  <div className="w-full aspect-[16/9] bg-white/[0.06] rounded-[18px] mb-4"></div>
                  <div className="px-3 space-y-3">
                    <div className="w-2/3 h-5 bg-white/[0.06] rounded-full"></div>
                    <div className="w-1/3 h-3 bg-white/[0.06] rounded-full"></div>
                    <div className="grid grid-cols-2 gap-3 pt-3">
                      <div className="w-full h-3 bg-white/[0.06] rounded-full"></div>
                      <div className="w-full h-3 bg-white/[0.06] rounded-full"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[24px] border border-[#F04438]/40 bg-[#121214] px-10 py-16 text-center">
              <AlertCircle className="mx-auto mb-3 size-8 text-[#FCA5A5]" />
              <p className="text-[15px] font-semibold text-white">
                Couldn’t load designs
              </p>
              <p className="mt-2 text-[13px] text-white/60">
                {error instanceof Error
                  ? error.message
                  : "Something went wrong."}
              </p>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[24px] border border-[#C9923B]/70 bg-[#0B0B0C] px-10 py-16 text-center shadow-[inset_0_0_90px_-20px_rgba(201,146,59,0.22)]">
              <div className="relative mb-5 flex items-center justify-center">
                <div className="relative w-[76px] sm:w-[88px] h-[46px] sm:h-[52px]">
                  <img
                    src="/customer/ai-insights-house.webp"
                    alt="House Illustration"
                    className="w-full h-full object-contain pointer-events-none select-none"
                  />
                </div>
              </div>
              <p
                className="font-header text-[22px] tracking-[-0.01em]"
                style={{ color: "#D6D3D1" }}
              >
                No drawings yet
              </p>
              <p className="mt-3 max-w-[420px] text-[14px] leading-relaxed text-white/55">
                Generate a plan in AI Studio and the drawings will show up here
                automatically.
              </p>
              <a
                href="/ai-planner"
                className="group mt-8 inline-flex h-12 items-center gap-2.5 rounded-full px-7 text-[14px] font-medium bg-[linear-gradient(100deg,#E3B25C_0%,#D7A44F_45%,#C08A33_100%)] hover:brightness-105 transition-[filter]"
                style={{ color: "#ffffff" }}
              >
                <Sparkles
                  className="size-4 shrink-0 text-white"
                  strokeWidth={1.75}
                />
                <span className="text-white">Open AI Studio</span>
              </a>
            </div>
          ) : (
            <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredDocuments.map((draw) => {
                // Cards carry the description only now — ID, revision, date and
                // source all moved into the detail modal.
                const subtitle = draw.description;
                const thumb = thumbnailFor(draw);

                return (
                  <div
                    key={draw.id}
                    className="group bg-[#121214] rounded-[28px] border border-[#C9923B]/45 p-3 shadow-[0_0_28px_-6px_rgba(201,146,59,0.20)] hover:shadow-[0_0_38px_-1px_rgba(201,146,59,0.35),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] hover:border-[#C9923B]/80 transition-all duration-500 ease-out flex flex-col hover:-translate-y-1"
                  >
                    {/* Media Header. Opens the detail modal — a button, not a
                      card-wide handler, so the footer links stay their own
                      targets and keyboard order stays sane. */}
                    <button
                      type="button"
                      onClick={() => setOpenDocId(draw.id)}
                      aria-label={`View full details for ${draw.title}`}
                      className="relative w-full aspect-[16/9] rounded-[22px] overflow-hidden bg-[#0D0C0B] mb-4 shadow-inner isolate block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24D]"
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
                            const fb = e.currentTarget
                              .nextElementSibling as HTMLElement | null;
                            if (fb) fb.style.display = "flex";
                          }}
                          className={cn(
                            "w-full h-full transition-transform duration-[1200ms] ease-out group-hover:scale-105",
                            draw.source === "ai-planner"
                              ? "object-contain bg-white p-2"
                              : "object-cover",
                          )}
                        />
                      ) : null}
                      {thumb ? (
                        <div
                          style={{ display: "none" }}
                          className="absolute inset-0 flex-col items-center justify-center p-4 bg-gradient-to-br from-[#17161A] to-[#0D0C0B]"
                        >
                          <HardHat className="size-10 text-white/20 mb-2" />
                          <span className="text-xs text-white/40 font-medium">
                            Preview unavailable
                          </span>
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#17161A] to-[#0D0C0B]">
                          <HardHat className="size-10 text-white/20 mb-2" />
                          <span className="text-xs text-white/40 font-medium">
                            No preview
                          </span>
                        </div>
                      )}

                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 mix-blend-multiply opacity-50 group-hover:opacity-70 transition-opacity duration-500 pointer-events-none" />

                      {/* No status badge — status reads from the detail modal. */}

                      {/* Hover affordance for the detail modal. Chip sits in the
                        top-right corner so it never covers the drawing itself. */}
                      <span className="absolute inset-0 z-[5] flex items-start justify-end p-3 bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#121214]/95 px-3 py-1.5 text-[11px] font-semibold text-[#C9A24D] ring-1 ring-inset ring-[#C9923B]/60 shadow-[0_6px_18px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                          <Maximize2 className="size-3 shrink-0" /> View details
                        </span>
                      </span>
                    </button>

                    {/* Information block */}
                    <div className="px-4 pb-2 flex-1 flex flex-col">
                      <button
                        type="button"
                        onClick={() => setOpenDocId(draw.id)}
                        className="text-left cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24D]"
                      >
                        {/* Colour on the inner span: `.dashboard-portal h3` sets a
                          dark ink colour that outranks a utility class on the h3. */}
                        <h3 className="font-header text-[20px] leading-tight tracking-[-0.02em] mb-1.5">
                          <span className="text-white group-hover:text-[#C9A24D] transition-colors">
                            {draw.title}
                          </span>
                        </h3>
                      </button>
                      {/* line-clamp + min-h keeps footers aligned across the row
                        whether a description runs one line or three. */}
                      <p className="text-[12px] text-white/55 font-medium leading-snug mb-4 line-clamp-2 min-h-[2.4em]">
                        {subtitle}
                      </p>

                      {/* Footer Actions. Equal-width columns — basis-0 so the
                        differing label widths don't skew the split. */}
                      <div className="mt-auto pt-4 border-t border-white/[0.08] flex items-center gap-2">
                        {draw.fileUrl ? (
                          <a
                            href={draw.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-9 flex-1 basis-0 rounded-full bg-[#C9923B] hover:bg-[#D8A24A] text-black text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(201,146,59,0.25)]"
                          >
                            <Eye className="size-3.5 shrink-0 text-black" />
                            <span className="text-black">Preview</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="h-9 flex-1 basis-0 rounded-full bg-[#17161A] border border-white/[0.08] text-white/30 text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
                          >
                            <Eye className="size-3.5 shrink-0" /> Preview
                          </button>
                        )}
                        {draw.fileUrl ? (
                          <a
                            href={draw.fileUrl}
                            download
                            // Inline colour: the global `a { color: inherit }` rule
                            // wins over a text-* utility.
                            style={{ color: "#ffffff" }}
                            className="h-9 flex-1 basis-0 rounded-full border border-white/[0.09] bg-[#17161A] hover:border-[#C9A24D]/45 hover:bg-[#1D1B19] text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5"
                            title="Download"
                          >
                            <Download className="size-3.5 shrink-0" /> Save
                          </a>
                        ) : null}
                        {draw.source === "ai-planner" ? (
                          <a
                            href="/ai-planner"
                            style={{ color: "#ffffff" }}
                            className="h-9 flex-1 basis-0 rounded-full border border-white/[0.09] bg-[#17161A] hover:border-[#C9A24D]/45 hover:bg-[#1D1B19] text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5"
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
                          dark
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
              subtitle={openDoc.description}
              thumb={thumbnailFor(openDoc)}
              fileUrl={openDoc.fileUrl}
              isAiPlanner={openDoc.source === "ai-planner"}
              groups={openDocGroups}
              onClose={() => setOpenDocId(null)}
            />
          ) : null}

          {/* ── 4. REVISION REQUEST MODULE ──────────────────────── */}
          <RevisionRequests projectId={projectId} />

          <section
            id="revision-form-section"
            className="bg-[#0B0B0C] rounded-[32px] border border-[#C9923B]/70 shadow-[inset_0_0_90px_-20px_rgba(201,146,59,0.20)] overflow-hidden mt-8"
          >
            <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-2">
              {/* Left: the form, on its own inset card raised off the section ground. */}
              <div className="rounded-[24px] bg-[#161617] p-6 md:p-8">
                <div className="mb-7">
                  {/* Inline colour: `.dashboard-portal h2` outranks a utility class. */}
                  <h2
                    className="font-header text-[21px] leading-tight tracking-[-0.01em] mb-2.5"
                    style={{ color: "#E9E7E4" }}
                  >
                    Request a Revision
                  </h2>
                  <p className="text-[13.5px] text-white/55">
                    Submit a request for the project architect to review. Track
                    progress and feedback in Revision requests.
                  </p>
                </div>

                {canRequestRevision && (
                  <form onSubmit={handleRevisionSubmit} className="space-y-6">
                    <div className="space-y-5">
                      <div>
                        <label className="block font-header text-[14px] font-bold text-white/85 mb-3">
                          01 / Drawing Type
                        </label>
                        <Select
                          options={drawingTypeOptions}
                          value={formData.drawingType}
                          onChange={(value) =>
                            setFormData({ ...formData, drawingType: value })
                          }
                          aria-label="Drawing type"
                          dark
                          buttonClassName="rounded-[18px] h-[62px] px-5 text-[14px] italic border-white/[0.06] bg-[#0E0E0F]"
                        />
                      </div>

                      <div>
                        <label className="block font-header text-[14px] font-bold text-white/85 mb-3">
                          02 // Detailed Description
                        </label>
                        <textarea
                          className="w-full min-h-[105px] rounded-[18px] border border-white/[0.06] bg-[#0E0E0F] px-5 py-4 text-[14px] text-white outline-none focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/15 hover:border-white/15 transition-all placeholder:text-white/35 resize-none"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              details: e.target.value,
                            })
                          }
                          aria-label="Revision details"
                          required
                          minLength={3}
                          maxLength={5000}
                          placeholder="For example: extend the master bedroom by 2 ft"
                          value={formData.details}
                        />
                      </div>
                    </div>

                    {/* Pill CTA, centred rather than full-width. */}
                    <div className="flex justify-center pt-1">
                      <button
                        className="h-12 rounded-full px-7 text-[14px] font-medium transition-[filter] flex items-center justify-center gap-2.5 bg-[linear-gradient(100deg,#E3B25C_0%,#D7A44F_45%,#C08A33_100%)] hover:brightness-105 group disabled:opacity-60"
                        disabled={
                          revisionMutation.isPending ||
                          !data ||
                          isError ||
                          data.revisions.remaining <= 0
                        }
                        type="submit"
                        style={{ color: "#ffffff" }}
                      >
                        {revisionMutation.isPending ? (
                          <>
                            <Loader2 className="size-4 shrink-0 animate-spin text-white" />{" "}
                            <span className="text-white">Processing...</span>
                          </>
                        ) : (
                          <>
                            <ArrowRight className="size-4 shrink-0 text-white group-hover:translate-x-0.5 transition-transform" />
                            <span className="text-white">Submit request</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
                {canRequestRevision && data?.revisions.remaining === 0 && (
                  <p role="status" className="mt-4 text-white/70">
                    All 3 included requests have been used. Paid revisions are
                    not available online.
                  </p>
                )}
              </div>

              {/* Right: quota + policy notes, straight on the section ground. */}
              <div className="px-1 pt-2 md:px-4">
                <h3
                  className="font-header text-[21px] mb-6"
                  style={{ color: "#E9E7E4" }}
                >
                  Revision Quota
                </h3>

                {/* Count and bar share a row — the bar reads as the count's gauge. */}
                <div className="rounded-[18px] bg-[#1A1A1B] px-5 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-[14px] font-medium text-white/75">
                      Included requests left
                    </p>
                    <History
                      className="size-4 shrink-0 text-[#C9A24D]"
                      strokeWidth={1.75}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center gap-4">
                    <p className="text-[18px] font-semibold leading-none text-white tabular-nums">
                      {isLoading
                        ? "…"
                        : (data?.revisions.remaining ?? "Unavailable")}
                    </p>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-[linear-gradient(90deg,#E3B25C_0%,#D9863A_100%)]"
                        style={{
                          width: `${((data?.revisions.used ?? 0) / (data?.revisions.freeLimit ?? 3)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-7 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="size-9 rounded-full bg-white/[0.05] flex items-center justify-center shrink-0">
                      <Clock
                        className="size-4 text-[#C9A24D]"
                        strokeWidth={1.75}
                      />
                    </div>
                    <div>
                      <p className="text-[14px] font-medium text-white/85 mb-1">
                        Request policy
                      </p>
                      <p className="text-[12.5px] text-white/45">
                        3 included requests per project. Each submitted request
                        counts, including completed or rejected requests. The
                        architect will share updates here; response times vary.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="size-9 rounded-full bg-white/[0.05] flex items-center justify-center shrink-0">
                      <AlertCircle
                        className="size-4 text-[#C9A24D]"
                        strokeWidth={1.75}
                      />
                    </div>
                    <div>
                      <p className="text-[14px] font-medium text-white/85 mb-1">
                        Additional Revisions
                      </p>
                      <p className="text-[12.5px] text-white/45">
                        Paid revisions are not available online. No payment is
                        collected through this form.
                      </p>
                    </div>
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

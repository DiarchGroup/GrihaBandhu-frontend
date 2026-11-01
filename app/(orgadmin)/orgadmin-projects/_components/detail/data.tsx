import { useMemo } from "react";
import {
  Home,
  Milestone,
  CreditCard,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Camera,
  Sparkles,
  Package,
  Ruler,
  ClipboardList,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PERMISSIONS, type Permission } from "@/lib/permissions";
import { orgLabel, type Project } from "@/lib/projects";
import {
  derivedDays,
  formatScheduleDate,
  totalDurationDays,
} from "@/lib/schedule";
import { isDemoProject } from "@/lib/demo";

// FNV-1a hash → non-negative int.
function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Stylised map thumbnail (inline SVG, no provider/network) seeded by location.
export function mapThumbnail(location: string): string {
  const s = seedFrom(location);
  const rx = 20 + (s % 40);
  const ry = 18 + ((s >> 3) % 30);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='128' height='88'>
    <rect width='128' height='88' fill='#1B2A24'/>
    <path d='M0 ${20 + (s % 12)}h128M0 ${52 + ((s >> 2) % 14)}h128M${28 + (s % 18)} 0v88M${86 - ((s >> 4) % 20)} 0v88'
      stroke='#2E4A3C' stroke-width='6' fill='none'/>
    <path d='M0 ${36 + ((s >> 5) % 10)}h128' stroke='#C9A24D' stroke-width='3' opacity='0.55' fill='none'/>
    <circle cx='${rx + 24}' cy='${ry + 22}' r='9' fill='#C9A24D' opacity='0.25'/>
    <circle cx='${rx + 24}' cy='${ry + 22}' r='4' fill='#C9A24D'/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// `permission` gates the tab when the caller's project permissions are known
// (see ProjectAccessProvider). Nothing here is keyed to a role name — the
// backend owns role→permission mapping.
//
// Each tab maps to the permission that governs its reads. Construction stages
// require project:view; their edit controls separately require milestone:edit.
// Materials sit under the BOQ
// (boq:view), documents and photos are project artefacts (project:view), and
// the AI planner drafts drawings (drawing:view). Several are "coming soon"
// placeholders today; gating them keeps a narrow role from seeing tabs it has
// no claim to.
export const TABS: Array<{
  key: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
}> = [
  {
    key: "overview",
    label: "Overview",
    icon: Home,
    permission: PERMISSIONS.dashboardView,
  },
  {
    key: "milestones",
    label: "Milestones",
    icon: Milestone,
    permission: PERMISSIONS.projectView,
  },
  {
    key: "payments",
    label: "Payments",
    icon: CreditCard,
    permission: PERMISSIONS.paymentView,
  },
  {
    key: "ai-planner",
    label: "AI Planner",
    icon: Sparkles,
    permission: PERMISSIONS.drawingView,
  },
  {
    key: "materials",
    label: "Materials",
    icon: Package,
    permission: PERMISSIONS.boqCreateEstimate,
  },
  {
    key: "boq",
    label: "BOQ",
    icon: ClipboardList,
    permission: PERMISSIONS.boqView,
  },
  {
    key: "floor-plans",
    label: "Floor Plans",
    icon: Ruler,
    permission: PERMISSIONS.drawingView,
  },
  {
    key: "documents",
    label: "Documents",
    icon: FileText,
    permission: PERMISSIONS.projectView,
  },
  {
    key: "photos",
    label: "Photos",
    icon: ImageIcon,
    permission: PERMISSIONS.logCreate,
  },
  {
    key: "camera",
    label: "Camera",
    icon: Camera,
    permission: PERMISSIONS.cameraView,
  },
  {
    key: "updates",
    label: "Updates",
    icon: MessageSquare,
    permission: PERMISSIONS.logCreate,
  },
];

export type ProjectModel = ReturnType<typeof buildModel>;

// Day counts are recomputed from the dates rather than trusting a stored value
// that may be a day stale. Everything else verbatim, "—" when absent.
function buildModel(p: Project) {
  const totalBudget = p.totalBudgetInr ?? 0;
  const amountPaid = p.amountPaidInr ?? 0;
  const pending = Math.max(0, totalBudget - amountPaid);
  const progress = p.progressPercent ?? 0;

  const derived = derivedDays(p.startDate, p.endDate);
  const daysOnSite = derived?.daysOnSite ?? p.daysOnSite ?? 0;
  const daysLeft = derived?.daysRemaining ?? p.daysRemaining ?? 0;
  const durationDays = totalDurationDays(p.startDate, p.endDate);

  const rawType = (
    p.projectType ?? (isDemoProject(p.id, p) ? "DEMO" : "REGULAR")
  )
    .toString()
    .trim()
    .toUpperCase();
  const projectType = rawType === "DEMO" ? "DEMO" : "REGULAR";

  return {
    name: p.name,
    // The real backend id, not a display code — API calls are keyed on it.
    projectId: p.id || "-",
    customer: p.customerName?.trim() || "-",
    clientEmail: p.clientEmail?.trim() || "-",
    clientPhone:
      (p.clientPhone ?? (p as any).customerPhone ?? (p as any).phone)?.trim() ||
      null,
    organization: p.organizationId ? orgLabel(p.organizationId) : "-",
    location: p.location?.trim() || "-",
    status: p.status ?? "Active",
    projectType,
    // Null when blank so the row drops rather than rendering an empty note.
    alert: p.alertText?.trim() || null,
    startDate: formatScheduleDate(p.startDate) ?? "-",
    endDate: formatScheduleDate(p.endDate) ?? "-",
    durationDays,
    progress,
    daysOnSite,
    daysLeft,
    totalBudget,
    amountPaid,
    pending,
  };
}

export function useProjectModel(p: Project): ProjectModel {
  return useMemo(() => buildModel(p), [p]);
}

export function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

import type { Project } from "@/lib/projects";

// FNV-1a hash → non-negative int. Same seeding used elsewhere so a project's
// generated document set is stable across renders.
function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export type DocCategory = "Drawings" | "Contracts" | "Permits" | "Receipts" | "Reports";
export type DocStatus = "approved" | "pending" | "rejected";

export type DocFile = {
  id: string;
  name: string;
  category: DocCategory;
  sizeKb: number;
  uploadedAt: string; // ISO
  status: DocStatus;
  uploadedBy: string;
};

export type DocumentProject = {
  id: string;
  name: string;
  code: string; // e.g. PRJ-1001
  location?: string;
  organization: string;
  status: string;
  progress: number; // 0–100
  daysOnSite: number;
  daysLeft: number;
  amountPaid: number;
  totalBudget: number;
  startDate: string; // ISO
  endDate: string; // ISO
  files: DocFile[];
};

const NOW = new Date("2026-07-23");

// Template docs a construction project accumulates over its lifecycle.
const TEMPLATES: { name: string; category: DocCategory; sizeKb: number }[] = [
  { name: "Approved Site Plan.pdf", category: "Drawings", sizeKb: 2458 },
  { name: "Structural Drawing.dwg", category: "Drawings", sizeKb: 8294 },
  { name: "Contract Agreement.pdf", category: "Contracts", sizeKb: 1126 },
  { name: "Building Permit.pdf", category: "Permits", sizeKb: 512 },
  { name: "Soil Test Report.pdf", category: "Reports", sizeKb: 1840 },
  { name: "Payment Receipt – Booking.pdf", category: "Receipts", sizeKb: 340 },
  { name: "MEP Layout.dwg", category: "Drawings", sizeKb: 6100 },
  { name: "Inspection Report – Foundation.pdf", category: "Reports", sizeKb: 980 },
];

const UPLOADERS = ["Arun Kumar", "Neha Sharma", "Rajesh Sundaram", "Vikram Iyer"];

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Build a deterministic document set spread across the project window.
function filesFor(p: DocumentProject): DocFile[] {
  const seed = seedFrom(p.id || p.name);
  const start = new Date(p.startDate).getTime();
  const end = new Date(p.endDate).getTime();
  const span = Math.max(end - start, 1);
  // 5–8 documents per project.
  const count = 5 + (seed % 4);

  return TEMPLATES.slice(0, count).map((t, i): DocFile => {
    const uploaded = new Date(start + (span * (i + 0.4)) / count);
    // Most docs are approved; sprinkle a pending / rejected for realism.
    const roll = (seed + i * 7) % 6;
    const status: DocStatus = roll === 0 ? "pending" : roll === 5 ? "rejected" : "approved";
    return {
      id: `${p.id}-doc-${i}`,
      name: t.name,
      category: t.category,
      sizeKb: t.sizeKb,
      uploadedAt: iso(uploaded),
      status,
      uploadedBy: UPLOADERS[(seed + i) % UPLOADERS.length],
    };
  });
}

// Turn a real Project into a document project with a generated file set.
export function toDocumentProject(p: Project, index: number): DocumentProject {
  const seed = seedFrom(p.id || p.name);
  const budget = p.totalBudgetInr ?? 15000000 + (seed % 25) * 1000000;
  const startYear = 2026;
  const startMonth = seed % 6; // Jan–Jun
  const start = new Date(startYear, startMonth, 1);
  const end = new Date(startYear, startMonth + 11, 28);
  const DAY = 86400000;

  const base: DocumentProject = {
    id: p.id,
    name: p.name,
    code: `PRJ-${1001 + index}`,
    location: p.location,
    organization: "GrihaBandhu Organization",
    status: p.status ?? "Active",
    progress: p.progressPercent ?? 0,
    daysOnSite: p.daysOnSite ?? Math.max(0, Math.round((NOW.getTime() - start.getTime()) / DAY)),
    daysLeft: p.daysRemaining ?? Math.max(0, Math.round((end.getTime() - NOW.getTime()) / DAY)),
    amountPaid: p.amountPaidInr ?? Math.round(budget * 0.4),
    totalBudget: budget,
    startDate: iso(start),
    endDate: iso(end),
    files: [],
  };
  base.files = filesFor(base);
  return base;
}

export type DocRollup = {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
};

export function rollup(files: DocFile[]): DocRollup {
  const r: DocRollup = { total: files.length, approved: 0, pending: 0, rejected: 0 };
  for (const f of files) {
    if (f.status === "approved") r.approved++;
    else if (f.status === "pending") r.pending++;
    else if (f.status === "rejected") r.rejected++;
  }
  return r;
}

// Approved share of a project's documents, as a percent.
export function approvedPercent(p: DocumentProject): number {
  if (p.files.length === 0) return 0;
  return Math.round((p.files.filter((f) => f.status === "approved").length / p.files.length) * 100);
}

export function formatSize(kb: number): string {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

export function formatDate(isoStr?: string): string {
  if (!isoStr) return "—";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export const CATEGORIES: DocCategory[] = ["Drawings", "Contracts", "Permits", "Receipts", "Reports"];

// Tint per category for the file-type icon tile.
export const CATEGORY_TINT: Record<DocCategory, string> = {
  Drawings: "bg-[#EFF5FF] text-[#2563EB]",
  Contracts: "bg-[#EEF2FF] text-[#4F46E5]",
  Permits: "bg-[#FFF7ED] text-[#C2410C]",
  Receipts: "bg-[#ECFDF5] text-[#059669]",
  Reports: "bg-[#FEF3F2] text-[#DC2626]",
};

export const STATUS_META: Record<DocStatus, { label: string; cls: string }> = {
  approved: { label: "Approved", cls: "bg-[#ECFDF5] text-[#059669] ring-[#C7EDD9]" },
  pending: { label: "Pending", cls: "bg-[#FEF6E7] text-[#B45309] ring-[#FBE2C0]" },
  rejected: { label: "Rejected", cls: "bg-[#FEF2F2] text-[#DC2626] ring-[#FBD5D5]" },
};

import { useMemo } from "react";
import { Home, Milestone, CreditCard, FileText, Image as ImageIcon, MessageSquare, ScrollText, Sparkles, Package, Ruler } from "lucide-react";
import { orgLabel, type Project } from "@/lib/projects";

// FNV-1a hash → non-negative int.
function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const DESCRIPTIONS = [
  "Construction of 4BHK villa with modern amenities and landscape.",
  "Full-scope duplex renovation including interiors and utilities.",
  "Multi-unit apartment build with structural and MEP works.",
  "Commercial office fit-out with turnkey handover.",
];

const TEAM_POOL = [
  { role: "Project Owner", name: "Rajesh Sundaram", email: "rajesh.sundaram@example.com", phone: "+91 98765 43210" },
  { role: "Customer", name: "Rajesh Sundaram", email: "rajesh.sundaram@example.com", phone: "+91 98765 43210" },
  { role: "Site Engineer", name: "Arun Kumar", email: "arun.kumar@example.com", phone: "+91 91234 56789" },
  { role: "Architect", name: "Neha Sharma", email: "neha.sharma@example.com", phone: "+91 99876 54321" },
  { role: "Finance Manager", name: "Vikram Iyer", email: "vikram.iyer@example.com", phone: "+91 90000 12345" },
  { role: "Procurement Lead", name: "Priya Menon", email: "priya.menon@example.com", phone: "+91 90011 22334" },
  { role: "Safety Officer", name: "Karan Bose", email: "karan.bose@example.com", phone: "+91 90055 66778" },
  { role: "Quality Inspector", name: "Divya Rao", email: "divya.rao@example.com", phone: "+91 90099 11223" },
];

const MILESTONE_STAGES = [
  { title: "Foundation & Plinth", date: "2 Jun 2026" },
  { title: "Structural Framework", date: "30 Jul 2026" },
  { title: "Brickwork & Plastering", date: "20 Aug 2026" },
  { title: "Electrical & Plumbing", date: "15 Oct 2026" },
  { title: "Finishing & Handover", date: "31 Dec 2026" },
];

type MilestoneStatus = "completed" | "in-progress" | "pending";
export type Milestone = { title: string; date: string; status: MilestoneStatus };

// Earlier stages complete first; the stage progress falls in is in-progress.
function milestonesFromProgress(progress: number): Milestone[] {
  const n = MILESTONE_STAGES.length;
  const done = Math.min(n, Math.floor((progress / 100) * n));
  return MILESTONE_STAGES.map((s, i) => {
    const status: MilestoneStatus =
      i < done ? "completed" : i === done && progress < 100 ? "in-progress" : "pending";
    return { ...s, status };
  });
}

const PAYMENT_INSTALLMENTS = [
  { title: "Booking Advance", date: "12 Mar 2026", amount: 2500000 },
  { title: "Foundation Complete", date: "10 Jun 2026", amount: 3500000 },
  { title: "Structure Complete", date: "2 Aug 2026", amount: 2500000 },
  { title: "Brickwork Complete", date: "30 Aug 2026", amount: 4500000 },
  { title: "Finishing Stage", date: "30 Nov 2026", amount: 5000000 },
  { title: "Handover", date: "31 Dec 2026", amount: 3000000 },
];

type PaymentStatus = "paid" | "due" | "upcoming";
export type Payment = { title: string; date: string; amount: number; status: PaymentStatus };

// Paid while running total ≤ amountPaid; first uncovered = due; rest upcoming.
function paymentsFromAmountPaid(amountPaid: number): Payment[] {
  let running = 0;
  let dueAssigned = false;
  return PAYMENT_INSTALLMENTS.map((p) => {
    running += p.amount;
    let status: PaymentStatus;
    if (running <= amountPaid) status = "paid";
    else if (!dueAssigned) { status = "due"; dueAssigned = true; }
    else status = "upcoming";
    return { ...p, status };
  });
}

export type DocTint = "red" | "blue" | "green" | "amber";
export type Doc = { name: string; size: string; date: string; tint: DocTint };
export const DOCUMENTS: Doc[] = [
  { name: "Approved Site Plan.pdf", size: "2.4 MB", date: "12 Mar 2026", tint: "red" },
  { name: "Structural Drawing.dwg", size: "8.1 MB", date: "5 Jun 2026", tint: "blue" },
  { name: "Contract Agreement.pdf", size: "1.1 MB", date: "10 Mar 2026", tint: "green" },
  { name: "Payment Receipt – Aug.pdf", size: "340 KB", date: "2 Aug 2026", tint: "amber" },
];

export type Photo = { caption: string; name: string; role: string };
export const PHOTOS: Photo[] = [
  { caption: "Brickwork on north wall complete", name: "Arun Kumar", role: "Site Engineer" },
  { caption: "Structural framework — final inspection", name: "Neha Sharma", role: "Architect" },
  { caption: "Plinth beam casting completed", name: "Arun Kumar", role: "Site Engineer" },
  { caption: "Rebar layout before column pour", name: "Arun Kumar", role: "Site Engineer" },
  { caption: "Site survey markers verified", name: "Neha Sharma", role: "Architect" },
  { caption: "Excavation progress, east boundary", name: "Arun Kumar", role: "Site Engineer" },
];

// AI planner suggestions — advisory only; nothing here writes to the schedule.
export type PlannerSuggestion = {
  title: string; detail: string; impact: string;
  severity: "risk" | "opportunity" | "info";
};
export const PLANNER_SUGGESTIONS: PlannerSuggestion[] = [
  {
    title: "Electrical & plumbing may slip 9 days",
    detail: "Brickwork is trending 4 days behind and the MEP crew is shared with two other sites that week.",
    impact: "Handover at risk", severity: "risk",
  },
  {
    title: "Pull tile procurement forward",
    detail: "Vitrified tile rates rise ~6% after the quarter close. Ordering against the finishing stage now locks the current rate.",
    impact: "Saves ~₹1.4L", severity: "opportunity",
  },
  {
    title: "Steel buffer is thin for the next pour",
    detail: "On-site rebar covers roughly 80% of the slab requirement at current consumption.",
    impact: "Reorder within 6 days", severity: "risk",
  },
  {
    title: "Monsoon window favours interior work",
    detail: "Shifting plastering ahead of external finishes keeps the crew productive through projected rain days.",
    impact: "Protects 11 working days", severity: "info",
  },
];

// Material ledger. `ordered`/`consumed` share the unit; delivered ≤ ordered.
export type MaterialLine = {
  name: string; unit: string; ordered: number; delivered: number; consumed: number; rateInr: number;
};
export const MATERIALS: MaterialLine[] = [
  { name: "OPC 53 Grade Cement", unit: "bags", ordered: 1800, delivered: 1450, consumed: 1310, rateInr: 420 },
  { name: "TMT Steel Rebar (Fe 550)", unit: "kg", ordered: 24000, delivered: 19200, consumed: 18400, rateInr: 68 },
  { name: "River Sand", unit: "cft", ordered: 5200, delivered: 5200, consumed: 4750, rateInr: 62 },
  { name: "Concrete Blocks", unit: "nos", ordered: 12500, delivered: 9800, consumed: 9150, rateInr: 48 },
  { name: "Vitrified Tiles", unit: "sqft", ordered: 4200, delivered: 0, consumed: 0, rateInr: 95 },
  { name: "Interior Emulsion Paint", unit: "ltr", ordered: 640, delivered: 240, consumed: 165, rateInr: 310 },
];

// Drawing set. Images point at the existing /images blueprints.
export type FloorPlan = {
  title: string; sub: string; image: string; rev: string; date: string;
  status: "Approved" | "In Review" | "Pending";
};
export const FLOOR_PLANS: FloorPlan[] = [
  { title: "Ground Floor Plan", sub: "Living, kitchen & utility layout", image: "/images/floor_plan.webp", rev: "Rev 4.2", date: "12 May 2026", status: "Approved" },
  { title: "3D Floor Plan", sub: "Furnished walkthrough reference", image: "/images/floor_plan_3d.webp", rev: "Rev 2.0", date: "28 May 2026", status: "Approved" },
  { title: "Electrical Layout", sub: "Load balancing & conduit runs", image: "/images/electrical_layout.webp", rev: "Rev 3.0", date: "5 Jun 2026", status: "In Review" },
  { title: "Plumbing Layout", sub: "Water lines & drainage", image: "/images/plumbing_layout.webp", rev: "Rev 1.2", date: "10 Jun 2026", status: "In Review" },
  { title: "Vastu Plan", sub: "Compliance zone map", image: "/images/vastu_plan.webp", rev: "Rev 1.0", date: "15 Jun 2026", status: "Approved" },
  { title: "Front Elevation", sub: "North facade render", image: "/images/villa_render.webp", rev: "Rev 2.1", date: "22 Jun 2026", status: "Pending" },
];

export type ActivityEntry = { text: React.ReactNode; time: string };
export const ACTIVITY: ActivityEntry[] = [
  { text: <>Vikram Iyer recorded a payment of <strong className="font-semibold text-white">₹45,00,000</strong> against Brickwork Complete milestone.</>, time: "Today, 9:40 AM" },
  { text: <>Rajesh Sundaram approved the updated structural drawing.</>, time: "Yesterday, 4:12 PM" },
  { text: <>Arun Kumar posted a new site update: &quot;Brickwork progressing on ground floor&quot;.</>, time: "12 Aug 2026" },
  { text: <>Neha Sharma marked milestone &quot;Structural Framework&quot; as completed.</>, time: "30 Jul 2026" },
  { text: <>Project status changed to <strong className="font-semibold text-white">Active</strong>.</>, time: "12 Mar 2026" },
];

export type Update = { title: string; body: string; author: string; date: string };
export const UPDATES: Update[] = [
  {
    title: "Brickwork progressing on ground floor",
    body: "Exterior brickwork on the north and east walls is complete. Interior partition walls begin next week.",
    author: "Arun Kumar", date: "12 Aug 2026",
  },
  {
    title: "Structural framework signed off",
    body: "Structural engineer completed final inspection of the RCC framework. No deviations found.",
    author: "Neha Sharma", date: "30 Jul 2026",
  },
  {
    title: "Foundation work completed",
    body: "Foundation and plinth beam casting completed a day ahead of schedule.",
    author: "Arun Kumar", date: "2 Jun 2026",
  },
];

// Deterministic placeholder image (inline SVG, no network) seeded by caption.
export function placeholderImage(caption: string): string {
  const s = seedFrom(caption);
  const hue = s % 360;
  const h2 = (hue + 40) % 360;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>
    <defs>
      <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0' stop-color='hsl(${hue},45%,72%)'/>
        <stop offset='1' stop-color='hsl(${h2},50%,52%)'/>
      </linearGradient>
      <pattern id='p' width='40' height='40' patternUnits='userSpaceOnUse'>
        <path d='M40 0H0V40' fill='none' stroke='rgba(255,255,255,0.14)' stroke-width='1'/>
      </pattern>
    </defs>
    <rect width='400' height='300' fill='url(#g)'/>
    <rect width='400' height='300' fill='url(#p)'/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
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

export const TABS = [
  { key: "overview", label: "Overview", icon: Home },
  { key: "milestones", label: "Milestones", icon: Milestone },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "ai-planner", label: "AI Planner", icon: Sparkles },
  { key: "materials", label: "Materials", icon: Package },
  { key: "floor-plans", label: "Floor Plans", icon: Ruler },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "photos", label: "Photos", icon: ImageIcon },
  { key: "updates", label: "Updates", icon: MessageSquare },
  { key: "activity", label: "Activity Log", icon: ScrollText },
];

export type ProjectModel = ReturnType<typeof buildModel>;

// Fields the API doesn't return yet (start/end dates, description, team,
// milestones, payments) still fall back to seeded placeholders; everything the
// backend does send is used verbatim. "—" marks a genuinely absent value
// rather than inventing one.
function buildModel(p: Project) {
  const seed = seedFrom(p.id || p.name || "seed");

  const totalBudget = p.totalBudgetInr ?? 0;
  const amountPaid = p.amountPaidInr ?? 0;
  const pending = Math.max(0, totalBudget - amountPaid);
  const progress = p.progressPercent ?? 0;
  const daysOnSite = p.daysOnSite ?? 0;
  const daysLeft = p.daysRemaining ?? 0;

  return {
    name: p.name,
    // The real backend id (project_ee298dfe-…), not a display code — it's what
    // API calls and support requests are keyed on.
    projectId: p.id || "—",
    customer: p.customerName?.trim() || "—",
    organization: p.organizationId ? orgLabel(p.organizationId) : "—",
    location: p.location?.trim() || "—",
    description: DESCRIPTIONS[seed % DESCRIPTIONS.length],
    status: p.status ?? "Active",
    startDate: "12 Mar 2026",
    endDate: "31 Dec 2026",
    progress,
    daysOnSite,
    daysLeft,
    totalBudget,
    amountPaid,
    pending,
    team: TEAM_POOL,
    milestones: milestonesFromProgress(progress),
    payments: paymentsFromAmountPaid(amountPaid),
  };
}

export function useProjectModel(p: Project): ProjectModel {
  return useMemo(() => buildModel(p), [p]);
}

// INR with Indian grouping.
export function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

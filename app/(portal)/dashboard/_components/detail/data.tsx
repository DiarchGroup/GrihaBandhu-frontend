import { useMemo } from "react";
import { Home, Milestone, CreditCard, FileText, Image as ImageIcon, MessageSquare, ScrollText } from "lucide-react";


// FNV-1a hash → non-negative int.
function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const CUSTOMERS = ["Rajesh Sundaram", "Ananya Kapoor", "Suman Verma", "Vikram Iyer", "Meera Nair"];
const LOCATIONS = ["Whitefield, Bengaluru, Karnataka", "Sarjapur Road, Bengaluru", "Pune, Maharashtra", "Goa", "Hebbal, Bengaluru"];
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

export type ActivityEntry = { text: React.ReactNode; time: string };
export const ACTIVITY: ActivityEntry[] = [
  { text: <>Vikram Iyer recorded a payment of <strong className="font-semibold text-[#111111]">₹45,00,000</strong> against Brickwork Complete milestone.</>, time: "Today, 9:40 AM" },
  { text: <>Rajesh Sundaram approved the updated structural drawing.</>, time: "Yesterday, 4:12 PM" },
  { text: <>Arun Kumar posted a new site update: &quot;Brickwork progressing on ground floor&quot;.</>, time: "12 Aug 2026" },
  { text: <>Neha Sharma marked milestone &quot;Structural Framework&quot; as completed.</>, time: "30 Jul 2026" },
  { text: <>Project status changed to <strong className="font-semibold text-[#111111]">Active</strong>.</>, time: "12 Mar 2026" },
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

export const TABS = [
  { key: "overview", label: "Overview", icon: Home },
  { key: "milestones", label: "Milestones", icon: Milestone },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "photos", label: "Photos", icon: ImageIcon },
  { key: "updates", label: "Updates", icon: MessageSquare },
  { key: "activity", label: "Activity Log", icon: ScrollText },
];

export type ProjectModel = ReturnType<typeof buildModel>;

function buildModel(p: any) {
  const seed = seedFrom(p.id || p.projectName || "seed");
  const idNum = (seed % 9000) + 1000;

  const totalBudget = p.totalBudgetInr ?? p.totalBudget ?? 21000000;
  const amountPaid = p.amountPaidInr ?? p.amountPaid ?? Math.round(totalBudget * 0.4);
  const pending = Math.max(0, totalBudget - amountPaid);
  const progress = p.progressPercent ?? p.progress ?? 49;
  const daysOnSite = p.daysOnSite ?? 130;
  const daysLeft = p.daysRemaining ?? p.daysLeft ?? 162;

  return {
    name: p.projectName || p.name,
    projectId: p.id || `PRJ-${String(idNum).padStart(4, "0")}`,
    customer: (p.customerName || p.customer) ?? CUSTOMERS[seed % CUSTOMERS.length],
    organization: "GrihaBandhu Organization",
    location: p.location ?? LOCATIONS[seed % LOCATIONS.length],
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

export function useProjectModel(p: any): ProjectModel {
  return useMemo(() => buildModel(p), [p]);
}

// INR with Indian grouping.
export function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

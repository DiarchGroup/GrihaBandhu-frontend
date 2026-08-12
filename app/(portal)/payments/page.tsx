"use client";

import { useState } from "react";
import { CheckCircle2, Clock, Landmark, Coins, Briefcase, Activity, ShieldCheck, Download, Search, Lock, AlertCircle, FileText, ArrowUpRight, Check, X, Bell, Zap, FileSignature, Loader2, Server, ArrowRight, Receipt, ChevronRight, BarChart3, Upload, CreditCard, ChevronDown } from "lucide-react";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { HeroStat } from "@/app/(portal)/dashboard/_components/detail/shared";
import { cn } from "@/lib/utils";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { useQuery } from "@tanstack/react-query";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";
import { Select } from "@/components/ui/select";

const CASH_FLOW_RANGES = [
  { value: "6m", label: "Last 6 Months" },
  { value: "12m", label: "Last 12 Months" },
  { value: "ytd", label: "Year to Date" },
];

// ─── Sparkline Component ──────────────────────────────────────────────────
function Sparkline({ data, color = "#C9A24D" }: { data: number[]; color?: string; }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data.map((val, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 30 - ((val - min) / range) * 24;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width="60" height="30" className="overflow-visible" preserveAspectRatio="none">
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// INR with Indian grouping.
function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

// "Today, 09:41" for recent edits, an absolute date beyond that. Null when the
// value is missing or unparseable, so the caller can drop the field.
function formatLastUpdated(value?: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  // Postgres timestamps arrive space-separated ("2026-08-03 13:57:51+05:30").
  const d = new Date(value.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return null;

  const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const dayDiff = Math.round(
    (midnight.getTime() - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000
  );

  if (dayDiff === 0) return `Today, ${time}`;
  if (dayDiff === 1) return `Yesterday, ${time}`;
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

// The backend sends snake_case (amount_inr / date_label / certification_note);
// the local repository shape is camelCase. Read both.
function msAmount(m: any): number | null {
  return num(m?.amountInr ?? m?.amount_inr);
}

function msDate(m: any): string | null {
  const v = m?.date ?? m?.dateLabel ?? m?.date_label;
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

function msNote(m: any): string | null {
  const v = m?.certificationNote ?? m?.certification_note;
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

const trustFeatures = [
  { icon: Lock, label: "256-Bit Bank Encryption" },
  { icon: ShieldCheck, label: "RERA Escrow Protected" },
  { icon: CheckCircle2, label: "PCI DSS Certified" },
  { icon: Activity, label: "Real-time Fraud Detection" },
  { icon: Zap, label: "Instant RTGS Settlement" }
];

// Status pill: a coloured dot leads the label. "Locked" reads as "Upcoming" —
// nothing is barred, it simply isn't its turn yet.
function StatusPill({ paid, due }: { paid: boolean; due: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium",
        paid
          ? "bg-[#22C55E]/15 text-[#4ADE80]"
          : due
            ? "bg-[#4F46E5]/30 text-[#C7D2FE]"
            : "bg-white/[0.07] text-white/45"
      )}
    >
      <span className="text-[9px] leading-none">●</span>
      {paid ? "Paid" : due ? "Due now" : "Upcoming"}
    </span>
  );
}

// One node on the payment timeline: summary always visible, detail on click.
// `fill` drives how much of the connector below this node is already settled.
function MilestoneRow({
  ms,
  index,
  last,
  fill,
}: {
  ms: any;
  index: number;
  last: boolean;
  fill: number;
}) {
  const [open, setOpen] = useState(false);

  const status = ms?.status ?? "Locked";
  const paid = status === "Paid";
  const due = status === "Due";
  const amount = msAmount(ms);
  const date = msDate(ms);
  const note = msNote(ms);

  const details: { label: string; value: string }[] = [];
  if (date) details.push({ label: "Schedule", value: date });
  if (amount !== null) details.push({ label: "Amount", value: inr(amount) });
  details.push({ label: "Status", value: status });
  details.push({ label: "Sequence", value: `Milestone ${ms?.sort_order ?? index + 1}` });
  if (note) details.push({ label: "Certification", value: note });

  return (
    <div className="relative pl-14">
      {/* Connector to the next node; the filled portion stops at the last
          settled payment so the track reads as progress, not decoration. */}
      {!last && (
        // Dashed gold rail rather than a solid filled track — progress reads
        // from the node styling now, so the rail is a connector only.
        <div className="absolute left-[31px] top-[68px] bottom-[-24px] border-l border-dashed border-[#C9923B]/45" />
      )}

      {/* Node: filled gold once settled, outlined while it is still ahead. */}
      <div
        className={cn(
          "absolute left-4 top-6 size-8 rounded-full grid place-items-center z-10 border transition-all",
          paid
            ? "bg-[#C9923B] border-[#C9923B] text-black"
            : "bg-[#101011] border-white/15 text-white/55"
        )}
      >
        <CreditCard className="size-3.5" strokeWidth={1.75} />
      </div>

      <div
        className={cn(
          "rounded-[20px] transition-all duration-300 overflow-hidden",
          open ? "bg-[#1C1C1E]" : "bg-[#161617] hover:bg-[#1C1C1E]"
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="w-full text-left p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
        >
          <div className="flex-1 min-w-0">
            <p className="text-[12.5px] text-white/70 mb-1">
              Payment {(index + 1).toString().padStart(2, "0")}
              {ms?.label ? ` - ${ms.label}` : ""}
            </p>
            {/* Inline colour: `.dashboard-portal h4` outranks a utility class. */}
            <h4
              className="font-header text-[17px] leading-tight truncate"
              style={{ color: paid || due ? "#E9E7E4" : "rgba(255,255,255,0.5)" }}
            >
              {ms?.label ?? "Milestone"}
            </h4>
          </div>

          {/* Pill, amount and chevron share one baseline row. */}
          <div className="flex items-center gap-4 shrink-0">
            <StatusPill paid={paid} due={due} />
            {amount !== null && (
              <p className="font-serif text-[19px] leading-none tabular-nums" style={{ color: "#E5C158" }}>
                {inr(amount)}
              </p>
            )}
            <ChevronDown
              className={cn(
                "size-4 text-white/50 shrink-0 transition-transform duration-300",
                open && "rotate-180"
              )}
            />
          </div>
        </button>

        {open && (
          <div className="px-5 pb-5">
            <dl className="border-t border-white/[0.08] pt-4">
              {details.map((d) => (
                <div
                  key={d.label}
                  className="flex items-start justify-between gap-6 py-3 border-b border-white/[0.07] last:border-0"
                >
                  <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40 shrink-0 pt-0.5">
                    {d.label}
                  </dt>
                  <dd className="text-[13px] font-medium text-right text-white">{d.value}</dd>
                </div>
              ))}
            </dl>
            {note && (
              <div className="flex items-start gap-2 mt-4 text-[11px] font-medium text-white/55">
                <FileSignature
                  className={cn("size-3.5 shrink-0 mt-0.5", paid ? "text-[#C9A24D]" : "text-white/25")}
                />
                <span>{note}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentsEscrowPage() {
  const { projectId } = useProjectAccess();

  // Fetch real project details from backend
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const { data: payments } = useQuery({
    queryKey: ["project-payments", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, "payments"),
    enabled: !!projectId,
    retry: false,
  });

  const projectName = project && !isForbidden(project) ? (project.project?.projectName ?? project.project?.project_name ?? project.project?.name ?? project.projectName ?? project.project_name ?? project.name ?? "Loading...") : "Loading...";

  // Nothing in the payments payload is dated, so the project record's own
  // timestamp is the only honest source. Dropped when it has none — a fixed
  // time here reads as fact.
  const projectRoot = project && !isForbidden(project) ? ((project as any).project ?? project) : null;
  const lastUpdated = formatLastUpdated(
    projectRoot?.lastUpdatedAt ?? projectRoot?.last_updated_at ?? projectRoot?.updated_at
  );

  // The backend returns these flat: { milestones, paidTotal, scheduleTotal,
  // dueMilestone }. `summary` is the local-repository shape, kept as a fallback.
  const pay = payments && !isForbidden(payments) ? (payments as any) : null;
  const payRoot = pay?.data ?? pay;
  const summary = payRoot?.summary ?? payRoot ?? {};

  const scheduleTotal = num(summary.scheduleTotal);
  const paidTotal = num(summary.paidTotal);
  // The *Label fields only exist in the local shape; the backend sends raw
  // integers, so format them as INR rather than printing "4000000".
  const scheduleLabel =
    summary.scheduleTotalLabel ?? (scheduleTotal === null ? "--" : inr(scheduleTotal));
  const paidLabel = summary.paidTotalLabel ?? (paidTotal === null ? "--" : inr(paidTotal));

  // Escrow balance is the unreleased remainder; only meaningful with both totals.
  const escrowBalance =
    scheduleTotal !== null && paidTotal !== null ? scheduleTotal - paidTotal : null;
  const releasedPct =
    scheduleTotal && scheduleTotal > 0 && paidTotal !== null
      ? Math.round((paidTotal / scheduleTotal) * 100)
      : null;

  // Milestone statuses are "Paid" | "Due" | "Locked" (see the payment_milestones
  // seed). No health score exists upstream, so the card reports settled-vs-total
  // milestones — a real count rather than a synthesised rating.
  const milestones: any[] = Array.isArray(payRoot?.milestones) ? payRoot.milestones : [];
  const paidCount = milestones.filter((m) => m?.status === "Paid").length;
  const dueCount = milestones.filter((m) => m?.status === "Due").length;

  // The one milestone the customer can act on next.
  const dueMilestone = payRoot?.dueMilestone ?? milestones.find((m) => m?.status === "Due") ?? null;
  const dueAmount = num(msAmount(dueMilestone));
  const duePctOfSchedule =
    dueAmount !== null && scheduleTotal && scheduleTotal > 0
      ? Math.round((dueAmount / scheduleTotal) * 100)
      : null;

  const [activeTab, setActiveTab] = useState("Escrow");
  const [isProcessing, setIsProcessing] = useState(false);
  const [cashFlowRange, setCashFlowRange] = useState("6m");

  const simulatePayment = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 2000);
  };

  return (
    <PermissionGate permission={PERMISSIONS.paymentView} title="Payments & Escrow">
      {/* Negative margins cancel the portal layout's gutter so the dark surface
          runs edge to edge under the navbar, matching the designs page. */}
      <div className="-mx-4 -mt-6 -mb-12 min-h-screen sm:-mx-8 bg-black p-3 sm:p-5 space-y-5 sm:space-y-8 font-sans text-white selection:bg-[#C9A24D] selection:text-black animate-fadeIn select-none relative z-0">

        {/* One constrained column so the hero and content share an edge. */}
        <div className="max-w-[1400px] mx-auto w-full space-y-5 sm:space-y-8">

        {/* ── 1. HERO SECTION: Financial Command Center ─────────────────────────── */}
        <div className="relative rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          <PageHeader
            dark
            className="pb-0 mb-0 border-b-0"
            title="Payments & Escrow"
            metadata={
              <>
                <PageHeaderMeta dark label="Project Name" value={projectName} />
                <PageHeaderMeta dark label="Contract Type" value="Turnkey Built" />
                <PageHeaderMeta
                  dark
                  label="Escrow Status"
                  value={<><CheckCircle2 className="size-3.5 inline mr-1 text-[#4ADE80]" /> Secured</>}
                />
                {lastUpdated ? (
                  <PageHeaderMeta
                    dark
                    label="Last Updated"
                    value={<><Clock className="size-3.5 text-[#C9A24D] inline mr-1" />{lastUpdated}</>}
                  />
                ) : null}
              </>
            }
            kpis={
              <>
                <HeroStat
                  label="Contract Value"
                  value={scheduleTotal === null ? "--" : scheduleLabel}
                  compact
                  image="/customer/card-holder.webp"
                />
                <HeroStat
                  label="Released amount"
                  value={paidTotal === null ? "--" : paidLabel}
                  compact
                  image="/customer/cash-envelope.webp"
                />
                <HeroStat
                  label="Escrow balance"
                  value={escrowBalance === null ? "--" : inr(escrowBalance)}
                  compact
                  image="/customer/payment-cards.webp"
                />
                <HeroStat
                  label="Milestones settled"
                  value={milestones.length === 0 ? "--" : `${paidCount}/${milestones.length}`}
                  image="/customer/payment-health.webp"
                />
              </>
            }
          />
        </div>

        {/* ── 2. ESCROW VAULT & ANALYTICS ──────────────────────────────────────── */}
        {/* Both panels share one gold-bordered shell; each is an inset card. */}
        <div className="grid lg:grid-cols-3 gap-5 rounded-[32px] border border-[#C9923B]/80 bg-[#0B0B0C] p-5 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_90px_-20px_rgba(201,146,59,0.22)]">

          {/* Escrow Vault Visualization. Inset card on the shared shell — the
              gold outline is carried by the shell and the sub-cards. */}
          <div className="lg:col-span-2 bg-[#161617] text-white rounded-[24px] p-7 relative overflow-hidden isolate">
            <div className="flex justify-between items-start gap-4 relative z-10">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 mb-3">
                  <Landmark className="size-4 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
                  <span className="font-header text-[14px] font-bold text-white/85">Escrow vault account</span>
                </div>
                <h2 className="font-serif text-[34px] leading-none tracking-tight" style={{ color: "#E9E7E4" }}>
                  {escrowBalance === null ? "--" : inr(escrowBalance)}
                </h2>
              </div>

              <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#C9923B]/60 bg-[#1E1A12] px-4 py-2.5 text-[13px] font-medium text-[#C9A24D]">
                <CheckCircle2 className="size-3.5 shrink-0" /> Fully funded
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 relative z-10 mt-7">
              <div className="bg-[#0E0E0F] border border-[#C9923B]/45 rounded-[18px] p-5">
                <p className="font-header text-[12.5px] font-bold text-white/70 mb-2">Upcoming release</p>
                <p className="font-serif text-[22px] leading-none text-white">{dueAmount === null ? "--" : inr(dueAmount)}</p>
                <div className="w-full h-1.5 bg-white/[0.10] rounded-full mt-4 overflow-hidden">
                  <div className="h-full bg-[#22C55E] rounded-full" style={{ width: `${duePctOfSchedule ?? 0}%` }} />
                </div>
                <p className="text-[10.5px] text-white/45 mt-2.5">
                  {dueMilestone?.label ?? "Nothing due right now"}
                </p>
              </div>
              <div className="bg-[#0E0E0F] border border-[#C9923B]/45 rounded-[18px] p-5">
                <p className="font-header text-[12.5px] font-bold text-white/70 mb-2">Total Released</p>
                <p className="font-serif text-[22px] leading-none text-white">{paidTotal === null ? "--" : paidLabel}</p>
                <div className="w-full h-1.5 bg-white/[0.10] rounded-full mt-4 overflow-hidden">
                  <div className="h-full bg-[#22C55E] rounded-full" style={{ width: `${releasedPct ?? 0}%` }} />
                </div>
                <p className="text-[10.5px] text-white/45 mt-2.5">
                  {releasedPct === null ? "--" : `${releasedPct}% of total contract`}
                </p>
              </div>
              <div className="bg-[#0E0E0F] border border-[#C9923B]/45 rounded-[18px] p-5 flex flex-col justify-center items-center text-center">
                <Activity className="size-5 text-white/70 mb-2.5" strokeWidth={1.5} />
                <p className="text-[13px] text-white">View audit report</p>
                <p className="text-[10.5px] text-white/45 mt-1">Generate by EY</p>
              </div>
            </div>

            {/* Caption sits under the cards here, not beside the balance. */}
            <p className="text-[13px] text-white/60 mt-6 relative z-10">Held securely in ICICI RERA designated account.</p>
          </div>

          {/* AI Financial Intelligence */}
          <div className="bg-[#161617] rounded-[24px] p-7 flex flex-col">
            <div className="flex items-center gap-4 mb-6">
              <div className="size-12 shrink-0 rounded-[14px] bg-white/[0.05] border border-white/[0.08] grid place-items-center">
                <BarChart3 className="size-5 text-[#C9A24D]" strokeWidth={1.5} />
              </div>
              <h3 className="font-serif text-[21px] tracking-tight" style={{ color: "#E9E7E4" }}>AI&nbsp; Insights</h3>
            </div>

            <div className="space-y-4 flex-1 mb-6">
              <div className="p-5 bg-[#1E1E20] rounded-[18px]">
                <p className="font-header text-[14px] font-bold text-white/55 mb-1.5">Timeline Risk</p>
                <p className="text-[13px] text-white/75 font-medium leading-relaxed">Project recently created. No timeline risks detected yet.</p>
              </div>
              <div className="p-5 bg-[#1E1E20] rounded-[18px]">
                <p className="font-header text-[14px] font-bold uppercase tracking-wide text-white/55 mb-1.5">Material Inflation Risk</p>
                <p className="text-[13px] text-white/75 font-medium leading-relaxed">Steel prices rising. Consider pre-paying for structural steel to lock in rates and save ₹1.2L.</p>
              </div>
            </div>

            <button className="w-full inline-flex items-center justify-center gap-2.5 text-[15px] font-medium text-[#C9A24D] hover:brightness-110 transition-[filter] mt-auto shrink-0 cursor-pointer">
              <Upload className="size-4 shrink-0" strokeWidth={1.75} />
              Generate full report
            </button>
          </div>

        </div>

        {/* ── 3. PAYMENT SCHEDULE ───────────────────────────────────────────────── */}
        <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
            <h2 className="font-serif text-[28px] tracking-tight" style={{ color: "#E9E7E4" }}>Payment Schedule</h2>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-[#241E12] text-[#C9A24D] text-[10px] font-bold uppercase tracking-widest rounded-full border border-[#C9923B]/40">
                {milestones.length === 0 ? "--" : `${paidCount}/${milestones.length} Settled`}
              </span>
              {scheduleTotal !== null && (
                <span className="px-3 py-1 bg-[#17161A] text-white/60 text-[10px] font-bold uppercase tracking-widest rounded-full border border-white/[0.09] tabular-nums">
                  {scheduleLabel}
                </span>
              )}
            </div>
          </div>

          {milestones.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center bg-[#131211] rounded-[24px] border border-dashed border-white/[0.10]">
              <div className="size-12 rounded-full bg-white/[0.05] border border-white/[0.08] grid place-items-center mb-4 text-[#C9A24D]">
                <Coins className="size-5" />
              </div>
              <p className="text-[14px] font-medium text-white/55 max-w-sm">
                No payment milestones have been scheduled for this project yet.
              </p>
            </div>
          ) : (
            <div className="space-y-7">
              {milestones.map((ms, i) => (
                <MilestoneRow
                  key={ms?.id ?? i}
                  ms={ms}
                  index={i}
                  last={i === milestones.length - 1}
                  // Full only when the next payment is already settled too;
                  // half-fill leads the eye to the milestone in play.
                  fill={
                    milestones[i + 1]?.status === "Paid"
                      ? 100
                      : ms?.status === "Paid"
                        ? 50
                        : 0
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* ── 4. PREMIUM PAYMENT METHODS ────────────────────────────────────────── */}
        <div>
          <h2 className="font-serif text-[28px] tracking-tight mb-6" style={{ color: "#E9E7E4" }}>Supported Payment Methods</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { name: "NEFT / RTGS", icon: Landmark, time: "Instant / 2hrs", fee: "Zero Fee", recommended: true },
              { name: "Corporate UPI", icon: Zap, time: "Instant", fee: "Zero Fee", recommended: false },
              { name: "Net Banking", icon: Server, time: "Instant", fee: "₹15 per tx", recommended: false },
              { name: "Home Loan EMI", icon: Briefcase, time: "Pre-approved", fee: "Zero Fee", recommended: true }
            ].map((method, idx) => (
              <div key={idx} className="bg-[#121214] border border-[#C9923B]/45 rounded-[24px] p-5 shadow-[0_0_28px_-6px_rgba(201,146,59,0.20)] hover:shadow-[0_0_38px_-1px_rgba(201,146,59,0.35)] hover:-translate-y-1 hover:border-[#C9923B]/80 transition-all cursor-pointer relative overflow-hidden group">
                {method.recommended && (
                  <div className="absolute top-0 right-0 bg-[#241E12] text-[#C9A24D] text-[8px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-xl">Preferred</div>
                )}
                <div className="size-12 rounded-full bg-white/[0.05] border border-[#C9923B]/40 grid place-items-center mb-4 text-[#C9A24D] group-hover:bg-[#C9923B]/15 transition-colors">
                  <method.icon className="size-5" />
                </div>
                <p className="font-medium text-[15px] text-white mb-1">{method.name}</p>
                <p className="text-[11px] text-white/45 flex items-center gap-1.5"><Clock className="size-3" /> {method.time}</p>
                <div className="mt-4 pt-4 border-t border-white/[0.08] flex justify-between items-center text-[11px] font-bold">
                  <span className="text-white/40 uppercase tracking-widest">{method.fee}</span>
                  <ArrowRight className="size-3.5 text-[#C9A24D] opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── 5. CASH FLOW ANALYTICS & INVOICE CENTER ───────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-8">

          {/* Cash Flow Analytics */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-8">
              <h3 className="font-serif text-[22px] tracking-tight" style={{ color: "#E9E7E4" }}>Cash Flow</h3>
              <Select
                dark
                options={CASH_FLOW_RANGES}
                value={cashFlowRange}
                onChange={setCashFlowRange}
                aria-label="Cash flow date range"
                className="w-auto shrink-0"
                buttonClassName="h-auto w-auto rounded-full px-3 py-1.5 text-[11px] font-bold text-white/70 bg-[#17161A]"
                // Pill is narrower than its labels, so the panel sizes to content
                // and hangs from the right edge to stay inside the card.
                listClassName="right-0 w-max min-w-full max-w-[70vw]"
                optionClassName="px-3 py-2 text-[11px] font-bold whitespace-nowrap"
              />
            </div>

            <div className="flex items-end justify-between gap-3 h-48 mb-6 relative">
              {/* Guide lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                <div className="w-full h-px bg-white/40" />
                <div className="w-full h-px bg-white/40" />
                <div className="w-full h-px bg-white/40" />
                <div className="w-full h-px bg-white/40" />
              </div>

              {/* Bars */}
              {[
                { in: 60, out: 40 },
                { in: 80, out: 50 },
                { in: 40, out: 60 },
                { in: 90, out: 30 },
                { in: 50, out: 40 },
                { in: 75, out: 55 }
              ].map((m, i) => (
                <div key={i} className="flex-1 flex gap-1 items-end h-full group">
                  <div className="w-1/2 bg-[#C9923B]/70 rounded-t-lg group-hover:bg-[#C9923B] transition-colors relative" style={{ height: `${m.in}%` }} />
                  <div className="w-1/2 bg-white/[0.12] rounded-t-lg group-hover:bg-white/20 transition-colors relative" style={{ height: `${m.out}%` }} />
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-6">
              <div className="flex items-center gap-2 text-[11px] font-bold text-white/45 uppercase tracking-widest"><span className="size-2.5 rounded-sm bg-[#C9923B]/70" /> Inflow</div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-white/45 uppercase tracking-widest"><span className="size-2.5 rounded-sm bg-white/[0.12]" /> Outflow</div>
            </div>
          </div>

          {/* Invoice Center */}
          <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-[22px] tracking-tight" style={{ color: "#E9E7E4" }}>Recent Invoices</h3>
              <button className="text-[11px] font-bold text-[#C9A24D] uppercase tracking-widest hover:underline cursor-pointer">View All</button>
            </div>

            {/* Hairline between rows rather than around each — the card border
                already frames the list. */}
            <div className="flex-1">
              {[
                { id: "INV-2026-089", vendor: "UltraTech Cement", amt: "--", status: "Paid", color: "text-[#6EE7B7] bg-[#4ADE80]/10" },
                { id: "INV-2026-090", vendor: "Studio Axis", amt: "--", status: "Paid", color: "text-[#6EE7B7] bg-[#4ADE80]/10" },
                { id: "INV-2026-091", vendor: "Tata Tiscon", amt: "--", status: "Pending", color: "text-[#C9A24D] bg-[#C9923B]/12" },
                { id: "INV-2026-092", vendor: "Ranchi Mining", amt: "--", status: "Processing", color: "text-[#C9A24D] bg-[#C9923B]/12" }
              ].map((inv, i) => (
                // Three columns on one centred baseline: identity, status,
                // amount. The pill is its own column so it reads down the list
                // rather than hanging off each vendor block.
                <div key={i} className="flex items-center gap-4 py-5 border-b border-white/[0.08] last:border-0 cursor-pointer group">
                  <div className="size-10 shrink-0 rounded-[12px] bg-white/[0.05] border border-[#C9923B]/40 grid place-items-center text-[#C9A24D] group-hover:bg-[#C9923B]/15 transition-colors">
                    <Receipt className="size-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[16px] text-white truncate">{inv.vendor}</p>
                    <p className="text-[12px] text-white/40 mt-1">{inv.id}</p>
                  </div>

                  {/* Status column: identity block and this wrapper both flex-1,
                      so they split the free space evenly. The pill sits at the
                      column's left edge, giving every row the same status
                      start-line whatever the vendor name's length. */}
                  <div className="flex-1 flex justify-start">
                    {/* Dot as a sized box, not a glyph — `●` sits high in its
                        line box and pulls the pill off centre. The -0.1em right
                        pad offsets `tracking-widest`'s trailing letter-space. */}
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest leading-none py-1.5 pl-2.5 pr-[calc(0.625rem-0.1em)] rounded-md",
                        inv.color
                      )}
                    >
                      <span className="size-1 shrink-0 rounded-full bg-current" />
                      {inv.status}
                    </span>
                  </div>

                  <p className="font-medium text-[16px] text-white shrink-0 tabular-nums">{inv.amt}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

        </div>
      </div>
    </PermissionGate>
  );
}

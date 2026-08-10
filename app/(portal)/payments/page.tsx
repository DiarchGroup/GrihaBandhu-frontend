"use client";

import { useState } from "react";
import { CheckCircle2, Clock, Landmark, Coins, Briefcase, Activity, ShieldCheck, Download, Search, Lock, AlertCircle, FileText, ArrowUpRight, Check, X, Bell, Zap, FileSignature, Loader2, Server, ArrowRight, Receipt, ChevronRight } from "lucide-react";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { KPICard } from "@/components/ui/kpi-card";
import { cn } from "@/lib/utils";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { useQuery } from "@tanstack/react-query";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";

// ─── Sparkline Component ──────────────────────────────────────────────────
function Sparkline({ data, color = "#2B0A45" }: { data: number[]; color?: string; }) {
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
        <div className="absolute left-[19px] top-9 bottom-[-28px] w-0.5 bg-zinc-100 rounded-full overflow-hidden">
          <div
            className="w-full bg-purple-400 rounded-full transition-[height] duration-500"
            style={{ height: `${fill}%` }}
          />
        </div>
      )}

      {/* Node */}
      <div
        className={cn(
          "absolute left-[9px] top-4 size-5 rounded-full grid place-items-center z-10 border-2 transition-all",
          paid
            ? "bg-purple-500 border-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.45)]"
            : due
              ? "bg-white border-yellow-500 text-yellow-600 shadow-[0_0_10px_rgba(234,179,8,0.45)]"
              : "bg-white border-zinc-300 text-zinc-300"
        )}
      >
        {paid ? (
          <CheckCircle2 className="size-3" strokeWidth={3} />
        ) : due ? (
          <Clock className="size-3" strokeWidth={3} />
        ) : (
          <Lock className="size-2.5" strokeWidth={3} />
        )}
      </div>

      <div
        className={cn(
          "border rounded-[24px] shadow-sm transition-all duration-300 overflow-hidden",
          due ? "bg-[#FDF9F0] border-[#F5E6C4]" : "bg-white border-[#ECE6DD]",
          open ? "shadow-md border-[#D0C9D6]" : "hover:shadow-md hover:border-[#D0C9D6]"
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="w-full text-left p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
        >
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-1">
              Payment {(index + 1).toString().padStart(2, "0")}
              {date ? ` • ${date}` : ""}
            </p>
            <h4
              className={cn(
                "font-header text-[20px] leading-tight truncate",
                paid || due ? "text-[#0D0B0E]" : "text-zinc-400"
              )}
            >
              {ms?.label ?? "Milestone"}
            </h4>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
              {amount !== null && (
                <p className="font-serif text-[20px] leading-none tabular-nums text-[#0D0B0E]">
                  {inr(amount)}
                </p>
              )}
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full border",
                  paid
                    ? "bg-purple-50 text-purple-700 border-purple-200"
                    : due
                      ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                      : "bg-zinc-50 text-zinc-500 border-zinc-200"
                )}
              >
                {status}
              </span>
            </div>
            <ChevronRight
              className={cn(
                "size-4 text-[#8F8A94] shrink-0 transition-transform duration-300",
                open && "rotate-90"
              )}
            />
          </div>
        </button>

        {open && (
          <div className="px-5 pb-5">
            <dl className="border-t border-[#ECE6DD] pt-4">
              {details.map((d) => (
                <div
                  key={d.label}
                  className="flex items-start justify-between gap-6 py-3 border-b border-[#ECE6DD] last:border-0"
                >
                  <dt className="text-[11px] font-bold uppercase tracking-widest text-[#8F8A94] shrink-0 pt-0.5">
                    {d.label}
                  </dt>
                  <dd className="text-[13px] font-medium text-right text-[#0D0B0E]">{d.value}</dd>
                </div>
              ))}
            </dl>
            {note && (
              <div className="flex items-start gap-2 mt-4 text-[11px] font-medium text-[#65606B]">
                <FileSignature
                  className={cn("size-3.5 shrink-0 mt-0.5", paid ? "text-purple-500" : "text-zinc-300")}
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

  const simulatePayment = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 2000);
  };

  return (
    <PermissionGate permission={PERMISSIONS.paymentView} title="Payments & Escrow">
      <div className="flex-1 flex flex-col overflow-hidden bg-[#FFFCF6] p-4 md:p-8 space-y-8 font-sans text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

        {/* ── 1. HERO SECTION: Financial Command Center ─────────────────────────── */}
        <PageHeader
          title="Payments & Escrow"
          metadata={
            <>
              <PageHeaderMeta label="Project Name" value={projectName} />
              {/* <PageHeaderMeta label="Contract Type" value="Turnkey Built" />
              <PageHeaderMeta label="Escrow Status" value={<><CheckCircle2 className="size-3.5 inline mr-1 text-purple-600" /> Secuyellow</>} /> */}
              {lastUpdated ? (
                <PageHeaderMeta
                  label="Last Updated"
                  value={<><Clock className="size-3.5 text-[#8F8A94] inline mr-1" />{lastUpdated}</>}
                />
              ) : null}
            </>
          }
          kpis={
            <>
              <KPICard
                label="Contract Value"
                value={scheduleTotal === null ? "--" : scheduleLabel}
                icon={Briefcase}
                compact
                trend={
                  milestones.length === 0
                    ? "--"
                    : `${milestones.length} milestone${milestones.length === 1 ? "" : "s"}`
                }
              />
              <KPICard
                label="Amount Paid"
                value={paidTotal === null ? "--" : paidLabel}
                icon={Coins}
                compact
                trend={releasedPct === null ? "--" : `${releasedPct}% released`}
                trendUp={releasedPct !== null && releasedPct > 0}
              />
              <KPICard
                label="Escrow Balance"
                value={escrowBalance === null ? "--" : inr(escrowBalance)}
                icon={Landmark}
                compact
                trend={escrowBalance === null ? "--" : "Unreleased"}
              />
              <KPICard
                label="Milestones Settled"
                value={milestones.length === 0 ? "--" : `${paidCount}/${milestones.length}`}
                icon={Activity}
                trend={
                  milestones.length === 0
                    ? "--"
                    : dueCount > 0
                      ? `${dueCount} due now`
                      : "Nothing due"
                }
                trendUp={milestones.length > 0 && dueCount === 0}
              />
            </>
          }
        />

        {/* ── 2. ESCROW VAULT & ANALYTICS ──────────────────────────────────────── */}
        <div className="grid lg:grid-cols-3 gap-8">

          {/* Luxury Escrow Vault Visualization */}
          <div className="lg:col-span-2 bg-[#2B0A45] text-white rounded-[32px] p-8 shadow-xl relative overflow-hidden isolate">
            <div className="absolute -top-20 -right-20 size-60 bg-purple-500/20 rounded-full blur-3xl mix-blend-screen" />
            <div className="absolute -bottom-20 -left-20 size-60 bg-indigo-500/20 rounded-full blur-3xl mix-blend-screen" />

            <div className="flex justify-between items-start mb-10 relative z-10">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="size-4 text-[#D4A34A]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-purple-200">Escrow Vault Account</span>
                </div>
                <h2 className="font-serif text-[36px] leading-none tracking-tight !text-white">
                  {escrowBalance === null ? "--" : inr(escrowBalance)}
                </h2>
                <p className="text-[12px] text-purple-200 mt-2">Held securely in ICICI RERA designated account.</p>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-500/20 border border-purple-500/30 text-purple-300 rounded-full text-[10px] font-bold uppercase tracking-widest">
                  <CheckCircle2 className="size-3" /> Fully Funded
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 relative z-10">
              <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-[20px] p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-200 mb-1">Upcoming Release</p>
                <p className="font-medium text-[20px]">{dueAmount === null ? "--" : inr(dueAmount)}</p>
                <div className="w-full h-1 bg-white/10 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-[#D4A34A]" style={{ width: `${duePctOfSchedule ?? 0}%` }} />
                </div>
                <p className="text-[10px] text-purple-300 mt-2">
                  {dueMilestone?.label ?? "Nothing due right now"}
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-[20px] p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-200 mb-1">Total Released</p>
                <p className="font-medium text-[20px]">{paidTotal === null ? "--" : paidLabel}</p>
                <div className="w-full h-1 bg-white/10 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-purple-400" style={{ width: `${releasedPct ?? 0}%` }} />
                </div>
                <p className="text-[10px] text-purple-300 mt-2">
                  {releasedPct === null ? "--" : `${releasedPct}% of total contract`}
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-[20px] p-5 flex flex-col justify-center items-center text-center">
                <Activity className="size-6 text-[#D4A34A] mb-2" />
                <p className="font-medium text-[13px]">View Audit Report</p>
                <p className="text-[10px] text-purple-200 mt-1">Generated by EY</p>
              </div>
            </div>
          </div>

          {/* AI Financial Intelligence */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm flex flex-col">
            <div className="flex items-center gap-2 mb-6">
              <div className="size-8 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center"><Zap className="size-4 text-[#D4A34A]" /></div>
              <h3 className="font-serif text-[22px] tracking-tight">AI Insights</h3>
            </div>

            <div className="space-y-5 flex-1 mb-6">
              <div className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[20px]">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-800 mb-1">Cash Flow Pyellowiction</p>
                <p className="text-[13px] text-purple-900 font-medium leading-relaxed">No shortage expected. Current escrow balance covers next 3 milestones comfortably.</p>
              </div>
              <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-[20px]">
                <p className="text-[10px] font-bold uppercase tracking-widest text-yellow-800 mb-1">Material Inflation Risk</p>
                <p className="text-[13px] text-yellow-900 font-medium leading-relaxed">Steel prices rising. Consider pre-paying for structural steel to lock in rates and save ₹1.2L.</p>
              </div>
            </div>

            <button className="w-full h-11 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] text-[#0D0B0E] text-[12px] font-bold hover:bg-[#2B0A45] hover:text-white transition-all shadow-sm mt-auto shrink-0">
              Generate Financial Report
            </button>
          </div>

        </div>

        {/* ── 3. PAYMENT SCHEDULE ───────────────────────────────────────────────── */}
        <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm">
          <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
            <h2 className="font-serif text-[28px] tracking-tight text-[#0D0B0E]">Payment Schedule</h2>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-widest rounded-full border border-purple-100">
                {milestones.length === 0 ? "--" : `${paidCount}/${milestones.length} Settled`}
              </span>
              {scheduleTotal !== null && (
                <span className="px-3 py-1 bg-[#FCFAF6] text-[#65606B] text-[10px] font-bold uppercase tracking-widest rounded-full border border-[#ECE6DD] tabular-nums">
                  {scheduleLabel}
                </span>
              )}
            </div>
          </div>

          {milestones.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center bg-[#FCFAF6] rounded-[24px] border border-[#ECE6DD] border-dashed">
              <div className="size-12 rounded-full bg-white border border-[#ECE6DD] grid place-items-center mb-4 text-[#A8A3AD] shadow-sm">
                <Coins className="size-5" />
              </div>
              <p className="text-[14px] font-medium text-[#8F8A94] max-w-sm">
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
          <h2 className="font-serif text-[28px] tracking-tight text-[#0D0B0E] mb-6">Supported Payment Methods</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { name: "NEFT / RTGS", icon: Landmark, time: "Instant / 2hrs", fee: "Zero Fee", recommended: true },
              { name: "Corporate UPI", icon: Zap, time: "Instant", fee: "Zero Fee", recommended: false },
              { name: "Net Banking", icon: Server, time: "Instant", fee: "₹15 per tx", recommended: false },
              { name: "Home Loan EMI", icon: Briefcase, time: "Pre-approved", fee: "Zero Fee", recommended: true }
            ].map((method, idx) => (
              <div key={idx} className="bg-white border border-[#ECE6DD] rounded-[24px] p-5 shadow-sm hover:shadow-[0_10px_30px_rgba(0,0,0,0.04)] hover:-translate-y-1 hover:border-[#2B0A45]/30 transition-all cursor-pointer relative overflow-hidden group">
                {method.recommended && (
                  <div className="absolute top-0 right-0 bg-[#2B0A45] text-[#D4A34A] text-[8px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-xl">Preferyellow</div>
                )}
                <div className="size-12 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center mb-4 group-hover:bg-[#2B0A45] group-hover:text-white transition-colors text-[#0D0B0E]">
                  <method.icon className="size-5" />
                </div>
                <p className="font-medium text-[15px] text-[#0D0B0E] mb-1">{method.name}</p>
                <p className="text-[11px] text-[#8F8A94] flex items-center gap-1.5"><Clock className="size-3" /> {method.time}</p>
                <div className="mt-4 pt-4 border-t border-[#ECE6DD] flex justify-between items-center text-[11px] font-bold">
                  <span className="text-[#A8A3AD] uppercase tracking-widest">{method.fee}</span>
                  <ArrowRight className="size-3.5 text-[#2B0A45] opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── 5. CASH FLOW ANALYTICS & INVOICE CENTER ───────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-8">

          {/* Cash Flow Analytics */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-serif text-[22px] tracking-tight">Cash Flow</h3>
              <select className="bg-[#FCFAF6] border border-[#ECE6DD] rounded-full px-3 py-1.5 text-[11px] font-bold text-[#0D0B0E] outline-none"><option>Last 6 Months</option></select>
            </div>

            <div className="flex items-end justify-between gap-3 h-48 mb-6 relative">
              {/* Guide lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                <div className="w-full h-px bg-[#8F8A94]" />
                <div className="w-full h-px bg-[#8F8A94]" />
                <div className="w-full h-px bg-[#8F8A94]" />
                <div className="w-full h-px bg-[#8F8A94]" />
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
                  <div className="w-1/2 bg-purple-100 rounded-t-lg group-hover:bg-purple-200 transition-colors relative" style={{ height: `${m.in}%` }} />
                  <div className="w-1/2 bg-purple-100 rounded-t-lg group-hover:bg-purple-200 transition-colors relative" style={{ height: `${m.out}%` }} />
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-6">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#8F8A94] uppercase tracking-widest"><span className="size-2.5 rounded-sm bg-purple-200" /> Inflow</div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#8F8A94] uppercase tracking-widest"><span className="size-2.5 rounded-sm bg-purple-200" /> Outflow</div>
            </div>
          </div>

          {/* Invoice Center */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-[22px] tracking-tight">Recent Invoices</h3>
              <button className="text-[11px] font-bold text-[#2B0A45] uppercase tracking-widest hover:underline">View All</button>
            </div>

            <div className="flex-1 space-y-4">
              {[
                { id: "INV-2026-089", vendor: "UltraTech Cement", amt: "--", status: "Paid", color: "text-purple-600 bg-purple-50" },
                { id: "INV-2026-090", vendor: "Studio Axis", amt: "--", status: "Paid", color: "text-purple-600 bg-purple-50" },
                { id: "INV-2026-091", vendor: "Tata Tiscon", amt: "--", status: "Pending", color: "text-yellow-600 bg-yellow-50" },
                { id: "INV-2026-092", vendor: "Ranchi Mining", amt: "--", status: "Processing", color: "text-yellow-600 bg-yellow-50" }
              ].map((inv, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-[16px] hover:bg-[#FCFAF6] transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="size-10 rounded-full bg-zinc-100 flex items-center justify-center text-[#8F8A94] group-hover:bg-white group-hover:shadow-sm transition-all">
                      <Receipt className="size-4" />
                    </div>
                    <div>
                      <p className="font-medium text-[13px] text-[#0D0B0E] mb-0.5">{inv.vendor}</p>
                      <p className="text-[11px] text-[#8F8A94] font-mono">{inv.id}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-[13px] text-[#0D0B0E] mb-0.5">{inv.amt}</p>
                    <span className={cn("text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md", inv.color)}>{inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </PermissionGate>
  );
}

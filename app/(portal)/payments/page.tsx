"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CreditCard,
  Clock,
  Lock,
  Landmark,
  Calculator,
  Download,
  Share2,
  Activity,
  ArrowRight,
  Coins,
  AlertTriangle,
  Receipt,
  Building,
  Percent,
  Sparkles,
  FileText,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  FileDown,
  Image,
  Loader2,
  Send,
  Star,
  Wallet,
  Shield,
  Flag,
  Calendar
} from "lucide-react";
import { cn } from "@/lib/utils";

type PaymentMilestone = { id: string; label: string; date: string; amount: string; amountInr: number; status: string; certificationNote: string };
type PaymentsResponse = {
  milestones: PaymentMilestone[];
  summary: {
    paidTotal: number;
    paidTotalLabel: string;
    scheduleTotal: number;
    scheduleTotalLabel: string;
    due: PaymentMilestone | null;
  };
};

async function fetchPayments(): Promise<PaymentsResponse> {
  const response = await fetch("/api/payments");
  if (!response.ok) throw new Error("Unable to load payments");
  return response.json();
}

async function createIntent(method: "upi" | "neft" | "emi") {
  const response = await fetch("/api/payments/intents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ method }),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? "Unable to create payment intent");
  }
  return response.json() as Promise<{ id: string; amountInr: number; method: string }>;
}

async function confirmPayment(paymentIntentId: string) {
  const response = await fetch("/api/payments/mock-confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentIntentId }),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? "Unable to confirm payment");
  }
  return response.json() as Promise<{ receipt: { receiptNumber: string } }>;
}

function ProgressRing({ percent, size = 48, stroke = 4.5, track = "rgba(0,0,0,0.03)", color = "#2B123C", className }: { percent: number; size?: number; stroke?: number; track?: string; color?: string; className?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percent / 100) * circumference;
  return (
    <svg width={size} height={size} className={className}>
      <circle stroke={track} fill="transparent" strokeWidth={stroke} r={radius} cx={size / 2} cy={size / 2} />
      <circle
        stroke={color}
        fill="transparent"
        strokeWidth={stroke}
        strokeDasharray={circumference + " " + circumference}
        style={{ strokeDashoffset, transition: "stroke-dashoffset 0.5s ease-in-out" }}
        r={radius}
        cx={size / 2}
        cy={size / 2}
        strokeLinecap="round"
        className="rotate-[-90deg] origin-center"
      />
    </svg>
  );
}

function TinySparkline({ data, color = "#2B123C" }: { data: number[]; color?: string }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data
    .map((val, index) => {
      const x = (index / (data.length - 1)) * 40;
      const y = 12 - ((val - min) / range) * 9;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width="40" height="12" className="overflow-visible opacity-50 select-none">
      <polyline fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

export default function PaymentsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["payments"], queryFn: fetchPayments });
  const [hoveredMilestone, setHoveredMilestone] = useState<number | null>(null);

  const actionMutation = useMutation({
    mutationFn: async (method: "upi" | "neft" | "emi") => {
      const intent = await createIntent(method);
      if (method === "upi") {
        const confirmed = await confirmPayment(intent.id);
        return { method, receiptNumber: confirmed.receipt.receiptNumber };
      }
      return { method, receiptNumber: null };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      if (result.method === "upi") showToast(`Mock payment successful. Receipt ${result.receiptNumber} generated.`);
      if (result.method === "neft") showToast("NEFT intent saved. Bank details copied for manual transfer tracking.");
      if (result.method === "emi") showToast("EMI assistance request saved. Partner bank team will follow up.");
    },
    onError: (error) => showToast(error instanceof Error ? error.message : "Payment action failed."),
  });

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center bg-[#FFFCF6]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-6 animate-spin text-[#2B123C]" />
          <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Loading financial ledger...</span>
        </div>
      </div>
    );
  }

  const milestones = data?.milestones ?? [];
  const due = data?.summary.due;
  const paidTotal = data?.summary.paidTotal ?? 6000000;
  const scheduleTotal = data?.summary.scheduleTotal ?? 12000000;

  const totalProjectValue = 12000000;
  const remainingProjectValue = totalProjectValue - paidTotal;
  const completionPercentage = Math.round((paidTotal / totalProjectValue) * 100);

  const milestonesMetadata = [
    { engineer: "Suresh Rao", appDate: "12 May 2026", released: "₹12.0L", doc: "Booking_Signoff.pdf", photo: "Site_Excavation.jpg" },
    { engineer: "Suresh Rao", appDate: "28 May 2026", released: "₹18.0L", doc: "Foundation_Signoff.pdf", photo: "Site_Foundation.jpg" },
    { engineer: "Rahul Ojha", appDate: "12 Jun 2026", released: "₹12.0L", doc: "Plinth_Signoff.pdf", photo: "Site_Plinth.jpg" },
    { engineer: "Rahul Ojha", appDate: "25 Jun 2026", released: "₹18.0L", doc: "GF_Columns_Signoff.pdf", photo: "Site_GF_Columns.jpg" },
    { engineer: "Pending Audit", appDate: "15 Jul 2026 (ETA)", released: "₹18.0L", doc: "GF_Slab_Draft.pdf", photo: "Site_Slab_Precheck.jpg" },
    { engineer: "Pending Audit", appDate: "Upcoming", released: "₹12.0L", doc: "FF_Columns_Draft.pdf", photo: "Pending" },
    { engineer: "Pending Audit", appDate: "Upcoming", released: "₹18.0L", doc: "FF_Slab_Draft.pdf", photo: "Pending" },
    { engineer: "Pending Audit", appDate: "Upcoming", released: "₹12.0L", doc: "Handover_Inspection.pdf", photo: "Pending" },
  ];

  return (
    <div className="min-h-screen bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans pb-16 text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04]">

      {/* TOAST */}
      {toastText && (
        <div className="fixed top-4 right-4 z-[9999] flex max-w-[340px] items-center gap-3 bg-white/95 backdrop-blur-md text-[#0D0B0E] px-4.5 py-4 rounded-2xl border border-black/[0.05] shadow-[0_20px_50px_rgba(43,18,60,0.06)] animate-fadeIn select-none font-sans">
          <span className="grid size-6 place-items-center rounded-full bg-[#2B123C]/10 text-[#2B123C]">
            <Check className="size-3.5" />
          </span>
          <span className="text-[12.5px] font-bold leading-tight">{toastText}</span>
        </div>
      )}

      {/* ── 1. EXECUTIVE HEADER ───────────────────────────────────────────── */}
      <div className="pt-2 pb-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#C9A24D] uppercase leading-none block mb-1">
              Escrow Accounting
            </span>
            <h1 className="font-serif font-medium text-[38px] sm:text-[56px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
              Payments &amp; Escrow
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[11.5px] text-zinc-500 font-sans">
              <span className="flex items-center gap-1.5">
                <Building className="size-3.5 text-zinc-400" />
                Project <strong className="text-[#0D0B0E] font-bold">Villa Ranchi // GRB-2026-0412</strong>
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="flex items-center gap-1.5">
                <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">₹1.20 Cr</span> Contract
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="flex items-center gap-1.5">
                <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#2B123C]">₹60L</span> Released
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="flex items-center gap-1.5">
                <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">₹60L</span> Remaining
              </span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="flex items-center gap-1.5">
                <span className="font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">50%</span> Completed
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0 select-none">
            <button
              onClick={() => showToast("Exporting official tax invoices as PDF...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="size-3.5 text-zinc-400" /> Export Invoices
            </button>
            <button
              onClick={() => showToast("Sharing financial ledger link...")}
              className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Share2 className="size-3.5 text-zinc-400" /> Share Ledger
            </button>
          </div>
        </div>

        {/* Live status pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 select-none border-b border-black/[0.04] pb-4">
          {[
            "Escrow Protected",
            "RERA Compliant",
            "Engineer Verified",
            "Bank Approved",
            "No Overdue Payments",
            "GST Ready"
          ].map((pill) => (
            <span
              key={pill}
              className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5"
            >
              <span className="size-1.5 bg-[#2B123C] rounded-full" />
              {pill}
            </span>
          ))}
        </div>
      </div>

      {/* ── 2. FINANCIAL OVERVIEW CARDS ────────────────────────────────────── */}
      <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 w-full select-none">
        {[
          { label: "Contract Value", val: "₹1.20 Cr", desc: "Full Project Budget", icon: FileText },
          { label: "Released Amount", val: `₹${(paidTotal / 100000).toFixed(0)}L`, desc: "Disbursed to Escrow", icon: Wallet },
          { label: "Remaining Balance", val: `₹${(remainingProjectValue / 100000).toFixed(0)}L`, desc: "Held in Lock", icon: Shield },
          { label: "Next Milestone", val: "₹18.0L", desc: "GF Slab Stage", icon: Flag },
          { label: "Completion Status", val: `${completionPercentage}%`, desc: "Certified Stage 4", icon: CheckCircle2 },
          { label: "Due Today", val: due ? `₹${(due.amountInr / 100000).toFixed(1)}L` : "₹0", desc: due ? "GF Slab Due" : "Cleared", icon: Calendar },
        ].map((card, i) => {
          const Icon = card.icon;
          const isLong = card.val.length > 7;
          return (
            <div key={card.label} className="flex flex-col min-w-0">
              {/* White Card Container */}
              <div
                className="bg-white border border-black/[0.05] rounded-[18px] p-5 shadow-none hover:shadow-[0_12px_24px_rgba(0,0,0,0.02)] hover:-translate-y-0.5 hover:border-[#2B123C]/20 transition-all duration-200 h-[125px] flex flex-col justify-between text-left min-w-0"
              >
                {/* Top Row: Icon + Label */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-full bg-[#2B123C]/5 text-[#2B123C] flex items-center justify-center shrink-0">
                    <Icon className="size-4.5" />
                  </div>
                  <span className="text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-[#8B8B8B] truncate block leading-none">
                    {card.label}
                  </span>
                </div>

                {/* Metric Value */}
                <div className="mt-4 flex-1 flex flex-col justify-end">
                  <strong className={cn("font-mono font-semibold tracking-[-0.02em] leading-none block select-all", isLong ? "text-[28px] sm:text-[30px]" : "text-[34px] sm:text-[38px]", card.label === "Next Milestone" ? "text-[#C9A24D]" : "text-[#0D0B0E]")}>
                    {card.val}
                  </strong>
                </div>
              </div>

              {/* Supporting Text aligned below the card */}
              <span className="text-[13px] font-sans font-normal text-[#6B7280] truncate block mt-2 px-1 text-left leading-tight">
                {card.desc}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── 3. TRUST BANNER ────────────────────────────────────────────────── */}
      <div className="bg-[#2B123C]/5 border border-[#2B123C]/10 rounded-[24px] p-6 flex flex-wrap justify-between items-center gap-6 select-none">
        {[
          { label: "256 Secure Transactions", icon: ShieldCheck },
          { label: "RERA Escrow Protected", icon: UserCheck },
          { label: "PCI DSS Certified", icon: CheckCircle2 },
          { label: "256-bit Encryption", icon: Lock },
          { label: "Zero Payment Delays", icon: Coins },
          { label: "Audit Trail Enabled", icon: FileText }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-center gap-2 text-zinc-650 text-[12.5px] font-medium">
              <span className="grid size-7 place-items-center rounded-full bg-[#2B123C]/10 text-[#2B123C] shrink-0">
                <Icon className="size-3.5" />
              </span>
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* ── 4. WORKSPACE GRID: Escrow, Timeline, Payments ─────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px]">

        {/* LEFT COLUMN: Escrow Card & Timeline */}
        <div className="space-y-8 text-left">

          {/* Premium Glass Escrow Card (Dark Forest Green) */}
          <div className="bg-gradient-to-br from-[#2B123C] to-[#1B1023] text-white border border-black/[0.04] rounded-[24px] p-7 shadow-lg relative overflow-hidden select-none">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Landmark className="size-48" />
            </div>

            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="font-serif font-medium text-[20px] tracking-[-0.03em] text-white">Escrow Vault</h3>
                <p className="text-[8px] text-white/50 font-mono tracking-widest uppercase mt-0.5">RERA Account Registry</p>
              </div>
              <span className="px-3 py-1 bg-white/10 text-white border border-white/20 rounded-full text-[9px] font-extrabold uppercase tracking-wider">
                BANK VERIFIED
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-8 items-center py-6">
              {/* Circular Progress Ring */}
              <div className="flex items-center gap-4">
                <div className="relative shrink-0 flex items-center justify-center">
                  <ProgressRing percent={completionPercentage} size={76} stroke={6} track="rgba(255,255,255,0.08)" color="#C9A24D" />
                  <span className="absolute font-mono text-sm font-semibold text-white">{completionPercentage}%</span>
                </div>
                <div>
                  <p className="text-[10px] text-white/60 uppercase font-bold tracking-wider">Total Released</p>
                  <p className="font-serif font-medium text-[26px] tracking-[-0.03em] leading-none mt-1">₹60.0L</p>
                  <p className="text-[10px] text-white/40 mt-1.5 leading-tight">50% of ₹1.20 Cr certified contract value</p>
                </div>
              </div>

              {/* Horizontal parameter bars */}
              <div className="space-y-3.5">
                {[
                  { label: "Protected Escrow", val: "₹1.20 Cr", pct: 100 },
                  { label: "Held in Lock", val: "₹60.0L", pct: 50 },
                  { label: "Released Disbursals", val: "₹60.0L", pct: 50 },
                  { label: "Next Pending Release", val: "₹18.0L", pct: 15 }
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/60">{row.label}</span>
                      <strong className="text-white font-mono font-semibold tabular-nums tracking-[-0.02em]">{row.val}</strong>
                    </div>
                    <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-[#C9A24D] rounded-full" style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-white/10 pt-4.5 text-xs text-white/80 font-bold select-none">
              <button onClick={() => showToast("Opening escrow ledger...")} className="hover:text-white flex items-center gap-1 cursor-pointer">
                <FileText className="size-3.5" /> View Escrow Ledger
              </button>
              <button onClick={() => showToast("Downloading monthly bank statement...")} className="hover:text-white flex items-center gap-1 cursor-pointer">
                <Download className="size-3.5" /> Download Statement
              </button>
            </div>
          </div>

          {/* Premium Payment Journey Timeline */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm space-y-6">
            <div>
              <h2 className="font-serif font-medium text-[26px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Payment Journey</h2>
              <p className="font-sans font-normal text-xs text-zinc-400 mt-1">Multi-stage construction verification pipeline. Hover nodes for parameters.</p>
            </div>

            <div className="relative pl-8 space-y-6">
              {/* Connected timeline line */}
              <div className="absolute top-2.5 bottom-2.5 left-[15px] w-1 bg-zinc-150 rounded" />

              {milestones.map((m, idx) => {
                const meta = milestonesMetadata[idx] ?? { engineer: "Suresh Rao", appDate: "Upcoming", released: m.amount, doc: "Signoff.pdf", photo: "Pending" };
                const isHovered = hoveredMilestone === idx;

                let dotStyle = "";
                let badgeStyle = "";
                let textStyle = "";

                if (m.status === "Paid") {
                  dotStyle = "bg-[#2B123C] border-[#2B123C] text-white";
                  badgeStyle = "bg-[#2B123C]/10 border-[#2B123C]/20 text-[#2B123C]";
                  textStyle = "text-[#0D0B0E]";
                } else if (m.status === "Due") {
                  dotStyle = "bg-white border-[#C9A24D] text-[#C9A24D] glowing-pulse-gold scale-105";
                  badgeStyle = "bg-[#C9A24D]/10 border-[#C9A24D]/20 text-[#C9A24D]";
                  textStyle = "text-[#0D0B0E]";
                } else {
                  dotStyle = "bg-[#FFFCF6] border-zinc-200 text-zinc-350 hover:border-zinc-400";
                  badgeStyle = "bg-zinc-50 border-zinc-100 text-zinc-450";
                  textStyle = "text-zinc-400";
                }

                return (
                  <div
                    key={m.id}
                    className="relative"
                    onMouseEnter={() => setHoveredMilestone(idx)}
                    onMouseLeave={() => setHoveredMilestone(null)}
                  >
                    {/* Node Dot */}
                    <span className={cn("absolute -left-[30px] top-1 grid size-7 place-items-center rounded-full border-2 transition-all duration-300 shadow-sm z-10 cursor-pointer", dotStyle)}>
                      {m.status === "Paid" ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : (
                        <span className="text-[10px] font-extrabold">{idx + 1}</span>
                      )}
                    </span>

                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={cn("font-serif font-medium text-[16px] sm:text-[18px] tracking-[-0.03em] leading-tight", textStyle)}>{m.label}</h4>
                          <span className={cn("px-2 py-0.5 border text-[9px] font-extrabold uppercase tracking-widest rounded-full leading-none", badgeStyle)}>
                            {m.status === "Paid" ? "Completed" : m.status === "Due" ? "Current Stage" : "Upcoming"}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-zinc-400 mt-1">{m.date} • {m.certificationNote}</p>
                      </div>

                      <strong className="text-[16px] font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">{m.amount}</strong>
                    </div>

                    {/* Popover metadata card */}
                    {isHovered && (
                      <div className="absolute left-8 bottom-full mb-3 w-72 bg-[#0D0B0E]/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-xl z-50 animate-fadeIn text-xs border border-white/10 select-none">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2 mb-2">
                          <strong className="font-extrabold text-white text-[12px]">{m.label} Details</strong>
                          <span className="text-[8.5px] font-extrabold bg-[#C9A24D] px-1.5 py-0.5 rounded text-white uppercase">{m.status}</span>
                        </div>
                        <div className="space-y-2 text-white/80">
                          <p className="text-[10px]"><span className="text-white/40 font-bold uppercase tracking-wider">Auditing Engineer:</span> <strong className="text-white">{meta.engineer}</strong></p>
                          <p className="text-[10px]"><span className="text-white/40 font-bold uppercase tracking-wider">Approval Date:</span> <strong className="text-white">{meta.appDate}</strong></p>
                          <p className="text-[10px]"><span className="text-white/40 font-bold uppercase tracking-wider">Value Released:</span> <strong className="text-white font-mono">{meta.released}</strong></p>

                          {meta.doc !== "Pending" && (
                            <div className="pt-2 border-t border-white/5 space-y-1.5 select-none">
                              <button onClick={() => showToast(`Opening invoice ${meta.doc}...`)} className="flex items-center gap-1.5 text-[9.5px] text-[#C9A24D] hover:underline font-bold w-full text-left">
                                <FileDown className="size-3.5 shrink-0" /> {meta.doc}
                              </button>
                              <button onClick={() => showToast(`Viewing photo ${meta.photo}...`)} className="flex items-center gap-1.5 text-[9.5px] text-[#C9A24D] hover:underline font-bold w-full text-left">
                                <Image className="size-3.5 shrink-0" /> {meta.photo}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => showToast("Opening full ledger schedule...")}
              className="mt-6 w-full h-11 inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.04] bg-[#FFFCF6] text-xs font-bold text-zinc-650 hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm"
            >
              <FileText className="size-3.5 text-zinc-400" /> View Full Payment Schedule
            </button>
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm space-y-4">
            <h3 className="font-serif font-medium text-[22px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Recent Activity</h3>

            <div className="relative pl-6 space-y-4 select-none text-[11.5px] text-zinc-500">
              <div className="absolute top-1 bottom-1 left-2.5 w-0.5 bg-zinc-100 rounded" />

              <div className="relative">
                <span className="absolute -left-[20px] top-0.5 size-2 bg-[#2B123C] rounded-full" />
                <p className="font-bold text-[#0D0B0E]">Today</p>
                <p className="text-zinc-450 mt-0.5">Engineer Suresh Rao approved GF Slab casting audit. <strong className="text-[#2B123C]">₹18.0L scheduled</strong>.</p>
              </div>

              <div className="relative">
                <span className="absolute -left-[20px] top-0.5 size-2 bg-emerald-500 rounded-full" />
                <p className="font-bold text-[#0D0B0E]">Yesterday</p>
                <p className="text-zinc-450 mt-0.5">Escrow released payout allocation for Plinth slab <strong className="text-[#0D0B0E]">₹12.0L</strong>.</p>
              </div>

              <div className="relative">
                <span className="absolute -left-[20px] top-0.5 size-2 bg-zinc-300 rounded-full" />
                <p className="font-bold text-[#0D0B0E]">3 Days Ago</p>
                <p className="text-zinc-450 mt-0.5">Axis Concrete structural compliance certificate verified.</p>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Payments, Loan Assistance, AI Insights */}
        <div className="space-y-6 self-start lg:sticky lg:top-4 select-none text-left">

          {/* Payment Methods Section */}
          <div className="space-y-3.5">
            <h3 className="font-serif font-medium text-[20px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Select Payment Method</h3>

            <div className="space-y-3">
              {[
                { method: "upi" as const, name: "UPI / Instant Transfer", desc: "Razorpay secure channels", time: "Instant (recommended)", banks: "All major banks", icon: CreditCard },
                { method: "neft" as const, name: "Net Banking / RTGS / NEFT", desc: "Manual wire bank routing", time: "1-2 hrs clearance", banks: "SBI, HDFC, ICICI, etc.", icon: Landmark },
                { method: "emi" as const, name: "EMI Financing Pre-Approval", desc: "Leverage bank partner credit", time: "24-48 hrs approval", banks: "Bajaj, HDFC, SBI", icon: Calculator }
              ].map((pm) => {
                const Icon = pm.icon;
                return (
                  <div
                    key={pm.name}
                    onClick={() => {
                      if (!actionMutation.isPending && due) {
                        actionMutation.mutate(pm.method);
                      } else if (!due) {
                        showToast("No current payments are due.");
                      }
                    }}
                    className="bg-white border border-black/[0.04] rounded-2xl p-4.5 shadow-sm hover:shadow-[0_12px_30px_rgba(0,0,0,0.03)] hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between group relative overflow-hidden select-none"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="grid size-10 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C] shrink-0 transition-transform duration-200 group-hover:scale-105">
                        <Icon className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#0D0B0E] leading-tight group-hover:text-[#2B123C] transition-colors">{pm.name}</p>
                        <p className="text-[10px] text-zinc-400 mt-0.5 truncate">{pm.desc}</p>
                        <p className="text-[9px] text-[#C9A24D] font-bold uppercase tracking-wider mt-1">{pm.time} • {pm.banks}</p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-zinc-300 group-hover:text-[#2B123C] shrink-0 transition-colors" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Premium Loan Assistance Section */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm space-y-4">
            <div>
              <h3 className="font-serif font-medium text-[16px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Home loan assistance</h3>
              <p className="text-[10px] text-zinc-450 mt-0.5">Pre-approved credit routes. Code: <strong className="text-[#0D0B0E] font-mono">GRB-HOME-2026</strong></p>
            </div>

            <div className="space-y-3 select-none">
              {[
                { bank: "SBI Home Loan", rate: "8.50%", stars: 5, details: "Fast Approval", color: "text-[#C9A24D]" },
                { bank: "HDFC Home Credit", rate: "8.65%", stars: 5, details: "Lowest EMI", color: "text-[#2B123C]" },
                { bank: "Bajaj Finserv", rate: "9.00%", stars: 4, details: "Instant Processing", color: "text-zinc-550" }
              ].map((loan) => (
                <div key={loan.bank} className="flex items-center justify-between gap-2 border-b border-[#F3F4F6] last:border-b-0 pb-3 last:pb-0">
                  <div className="flex gap-2.5 min-w-0">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FFFCF6] text-zinc-400 border border-black/[0.03]">
                      <Landmark className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[#0D0B0E] truncate leading-tight">{loan.bank}</div>
                      <div className="text-[9px] text-[#C9A24D] font-bold uppercase tracking-wider mt-1">{loan.details}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <strong className="text-sm text-[#2B123C] font-mono font-semibold tracking-tight">{loan.rate}</strong>
                    <div className="flex gap-0.5 mt-0.5 justify-end">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={cn("size-2", i < loan.stars ? "text-[#C9A24D] fill-[#C9A24D]" : "text-zinc-200")} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => showToast("Requesting home loan eligibility check...")}
              className="w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-full border border-black/[0.04] bg-[#FFFCF6] text-[11px] font-bold text-zinc-650 hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm"
            >
              <Check className="size-3.5 text-[#2B123C]" /> Check eligibility <ArrowRight className="size-3.5" />
            </button>
          </div>

          {/* AI Financial Insights */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 shadow-sm space-y-4">
            <div className="flex items-center gap-2 select-none">
              <span className="relative grid size-8 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C]">
                <span className="absolute size-2 bg-[#C9A24D] rounded-full top-0 right-0 animate-ping" />
                <Sparkles className="size-4.5 text-[#2B123C]" />
              </span>
              <div>
                <h3 className="font-serif font-medium text-[16px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Financial Insights</h3>
                <p className="text-[8px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">Procurement co-pilot</p>
              </div>
            </div>

            <div className="space-y-2 text-[11.5px] select-none leading-relaxed">
              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl text-zinc-550">
                Next escrow release expected in <strong className="text-[#0D0B0E] font-bold">4 Days</strong>.
              </div>
              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl text-zinc-550">
                Predicted spend for coming floor structures: <strong className="text-[#2B123C] font-bold">₹18L</strong>.
              </div>
              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl text-zinc-550">
                Material procurement indexes variance: <strong className="text-red-500 font-bold">↑ 4.8%</strong>.
              </div>
              <div className="p-3 bg-[#FFFCF6] border border-black/[0.03] rounded-2xl text-zinc-550">
                Suggested optimization: <strong className="text-[#2B123C] font-bold">₹2.1L</strong>.
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

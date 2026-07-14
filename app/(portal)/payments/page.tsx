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
} from "lucide-react";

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

function ProgressRing({ percent, size = 48, stroke = 4.5, track = "#E5E7EB", color = "#D6A34A", className }: { percent: number; size?: number; stroke?: number; track?: string; color?: string; className?: string }) {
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

const homeLoans = [
  { bank: "SBI Home Loan", desc: "Up to 80% · 30-year tenure", rate: "8.5% p.a." },
  { bank: "HDFC Ltd", desc: "Faster approval · NRI welcome", rate: "8.65% p.a." },
  { bank: "Bajaj Finserv", desc: "EMI starts after construction", rate: "9.0% p.a." },
];

export default function PaymentsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["payments"], queryFn: fetchPayments });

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

  const milestones = data?.milestones ?? [];
  const due = data?.summary.due;
  const paidTotal = data?.summary.paidTotal ?? 6000000;
  const scheduleTotal = data?.summary.scheduleTotal ?? 12000000;

  const totalProjectValue = 12000000;
  const remainingProjectValue = totalProjectValue - paidTotal;
  const completionPercentage = Math.round((paidTotal / totalProjectValue) * 100);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  const getStatus = (status: string, idx: number) => {
    if (status === "Paid") {
      return { icon: <Check className="size-3.5 text-[#22C55E]" />, badge: "bg-[#22C55E]/10 border-[#22C55E]/20 text-[#22C55E]", text: "Paid", note: "Completed" };
    }
    if (status === "Due") {
      return { icon: <Clock className="size-3.5 text-[#D6A34A] animate-pulse" />, badge: "bg-[#D6A34A]/10 border-[#D6A34A]/20 text-[#D6A34A]", text: "In Progress", note: "Certified" };
    }
    if (idx === 5) {
      return { icon: <Activity className="size-3.5 text-blue-600 animate-pulse" />, badge: "bg-blue-500/10 border-blue-500/20 text-blue-700", text: "Under Review", note: "Verification pending" };
    }
    return { icon: <Lock className="size-3 text-[#9CA3AF]" />, badge: "bg-[#FAFAF8] text-[#9CA3AF] border-[#E5E7EB]", text: "Pending", note: "Upcoming" };
  };

  return (
    <div className="space-y-5 sm:space-y-6 font-sans text-[#111111] pb-8 sm:pb-12 animate-fadeIn">
      {/* TOAST */}
      {toastText && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:top-6 sm:right-6 z-[9999] flex sm:max-w-[360px] items-center gap-3 bg-white text-[#111111] px-4 py-3.5 rounded-[16px] border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.08)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#22C55E]/10 text-[#22C55E] shrink-0">
            <Check className="size-3.5" />
          </span>
          <span className="font-inter text-sm font-semibold">{toastText}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <h1 className="font-sans text-[20px] sm:text-[29px] lg:text-[30px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none uppercase">
            Payments &amp; Escrow
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed max-w-md">
            Review billing schedules, certified stages, release escrow milestones, or plan credit lines.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <button
            onClick={() => showToast("Exporting official tax invoices as PDF...")}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#111111] px-4 py-2.5 hover:bg-neutral-50 cursor-pointer shadow-sm transition-all"
          >
            <Download className="size-4 text-[#6B7280]" /> Export Invoices
          </button>
          <button
            onClick={() => showToast("Sharing financial ledger link...")}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#111111] px-4 py-2.5 hover:bg-neutral-50 cursor-pointer shadow-sm transition-all"
          >
            <Share2 className="size-4 text-[#6B7280]" /> Share Ledger
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS + AMOUNT DUE */}
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1fr_260px]">
        {/* 5 summary cards */}
        <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5">
          {[
            { label: "Project ID", val: "GRB-0412", desc: "Plot Size", icon: Building },
            { label: "Contract Total", val: "₹1.20 Cr", desc: "Full Scope", icon: Landmark },
            { label: "Amount Paid", val: `₹${(paidTotal / 100000).toFixed(0)}L`, desc: `${completionPercentage}% Disbursed`, icon: Coins },
            { label: "Payable Balance", val: `₹${(remainingProjectValue / 100000).toFixed(0)}L`, desc: "3 Stages Left", icon: Receipt },
            { label: "Completion Status", val: `${completionPercentage}%`, desc: "Stage certified", icon: Percent, type: "ring" },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`bg-white border border-[#E5E7EB] rounded-2xl p-4 shadow-sm flex items-center justify-between gap-2 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  i === 4 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] text-[#9CA3AF] font-bold uppercase tracking-wider block">{card.label}</span>
                  <strong className="text-[#111111] block text-lg sm:text-xl font-extrabold mt-1.5 leading-none">{card.val}</strong>
                  <span className="text-[9px] text-[#9CA3AF] mt-1 block">{card.desc}</span>
                </div>
                <div className="shrink-0">
                  {card.type === "ring" ? (
                    <div className="relative flex items-center justify-center">
                      <ProgressRing percent={completionPercentage} size={42} stroke={4} />
                      <span className="absolute text-[8px] font-bold text-[#D6A34A]">{completionPercentage}%</span>
                    </div>
                  ) : (
                    <span className="grid size-9 place-items-center bg-[#FAFAF8] border border-[#E5E7EB] rounded-xl text-[#D6A34A]">
                      <Icon className="size-4" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Amount due now — dark card */}
        <div className="bg-[#111111] rounded-2xl p-5 text-white flex flex-col items-center justify-center text-center shadow-md">
          <span className="text-[9px] font-bold uppercase tracking-widest text-white/60">Amount Due Now</span>
          <div className="text-[30px] font-extrabold mt-1 leading-none text-[#D6A34A]">
            {due ? `₹${due.amountInr.toLocaleString("en-IN")}` : "₹0"}
          </div>
          <span className="text-[10px] text-white/50 mt-2">{due ? due.label : "No payment currently due"}</span>
        </div>
      </div>

      {/* CERTIFICATION SEAL + upcoming/certified minis */}
      <div className="bg-[#D6A34A]/5 border border-[#D6A34A]/15 rounded-2xl p-4 sm:p-6 grid md:grid-cols-[1.1fr_0.9fr] gap-4 items-center">
        <div className="flex gap-3 sm:gap-4">
          <span className="grid size-11 sm:size-12 place-items-center bg-[#D6A34A]/10 border border-[#D6A34A]/20 rounded-xl text-[#D6A34A] shrink-0">
            <Sparkles className="size-5 sm:size-6 animate-pulse" />
          </span>
          <div>
            <h4 className="font-sans text-sm sm:text-base font-bold text-[#111111] leading-tight">Disbursement Milestone Certified</h4>
            <p className="text-[11px] sm:text-xs text-[#6B7280] mt-1 leading-relaxed">
              Engineer <strong className="text-[#111111]">Suresh Rao</strong> signed off the Ground Floor Columns audit. Budget released, verified secure and PCI-compliant.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 md:justify-end">
          <div className="flex-1 md:flex-none bg-white border border-[#E5E7EB] rounded-xl p-3 shadow-sm min-w-[120px]">
            <span className="text-[8px] text-[#9CA3AF] uppercase tracking-widest block font-bold">Upcoming Payout</span>
            <strong className="text-sm text-[#111111] block mt-1">{due ? due.label : "GF Slab Stage"}</strong>
          </div>
          <div className="flex-1 md:flex-none bg-white border border-[#E5E7EB] rounded-xl p-3 shadow-sm min-w-[120px]">
            <span className="text-[8px] text-[#9CA3AF] uppercase tracking-widest block font-bold">Certified Value</span>
            <strong className="text-sm text-[#EF4444] block mt-1">{due ? `₹${(due.amountInr / 100000).toFixed(1)}L` : "₹18.6L"}</strong>
          </div>
        </div>
      </div>

      {/* WORKSPACE: 3 columns */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">

        {/* COLUMN 1: Payment Milestone Journey */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-sans text-base font-bold text-[#111111] leading-tight">Payment Milestone Journey</h2>
              <p className="text-[11px] text-[#9CA3AF] mt-1">Construction milestones backed by engineer field protection.</p>
            </div>
            <span className="font-mono text-[10px] font-bold text-[#D6A34A] bg-[#D6A34A]/10 border border-[#D6A34A]/20 px-2.5 py-1 rounded-lg shrink-0 whitespace-nowrap self-start">
              ₹{paidTotal.toLocaleString("en-IN")}<br />Disbursed
            </span>
          </div>

          <div className="relative pl-6 space-y-4 flex-1">
            <div className="absolute top-1 bottom-1 left-[11px] w-px bg-[#E5E7EB]" />
            {milestones.map((m, idx) => {
              const s = getStatus(m.status, idx);
              return (
                <div key={m.id} className="relative">
                  <span className="absolute -left-[24px] top-0.5 grid size-6 place-items-center rounded-full bg-white border border-[#E5E7EB] shadow-sm z-10">
                    {s.icon}
                  </span>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-[13px] font-bold text-[#111111]">{m.label}</h4>
                        <span className={`px-1.5 py-0.5 border text-[8px] font-bold rounded-full capitalize ${s.badge}`}>{s.text}</span>
                      </div>
                      <p className="text-[10px] text-[#9CA3AF] mt-0.5">{m.date} · {s.note}</p>
                    </div>
                    <strong className="text-[13px] font-bold text-[#111111] font-mono shrink-0">{m.amount}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => showToast("Opening full payment schedule...")}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] text-xs font-bold text-[#111111] py-2.5 hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <FileText className="size-3.5 text-[#6B7280]" /> View Full Payment Schedule
          </button>
        </div>

        {/* COLUMN 2: Escrow release status — dark */}
        <div className="bg-[#0E1116] rounded-2xl p-4 sm:p-5 text-white flex flex-col shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#D6A34A] flex items-center gap-1.5">
              <Sparkles className="size-3.5" /> Escrow Release Status
            </h3>
            <span className="px-2 py-0.5 bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/25 rounded-full text-[8px] font-bold uppercase tracking-wider">
              Bank Approved
            </span>
          </div>

          <div className="flex items-center gap-4 bg-white/5 border border-white/5 p-4 rounded-xl mb-3">
            <div className="relative shrink-0 flex items-center justify-center">
              <ProgressRing percent={completionPercentage} size={64} stroke={6} track="rgba(255,255,255,0.12)" />
              <span className="absolute font-mono text-xs font-bold text-white">{completionPercentage}%</span>
            </div>
            <div className="min-w-0">
              <div className="text-[8px] text-white/50 uppercase tracking-wider">Escrow Release</div>
              <div className="text-[12px] font-bold text-white mt-1 leading-snug">
                {completionPercentage}% of ₹1.20 Cr certified schedule total
              </div>
              <p className="text-[10px] text-white/40 mt-1 leading-normal">
                Funds released under multi-signature RERA broker trust accounts.
              </p>
            </div>
          </div>

          <div className="space-y-px rounded-xl overflow-hidden border border-white/5 flex-1">
            {[
              { label: "Total Escrow Amount", val: `₹${totalProjectValue.toLocaleString("en-IN")}`, color: "text-white" },
              { label: "Total Released", val: `₹${paidTotal.toLocaleString("en-IN")}`, color: "text-[#22C55E]" },
              { label: "Total Hold", val: `₹${remainingProjectValue.toLocaleString("en-IN")}`, color: "text-[#D6A34A]" },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between bg-white/[0.04] px-4 py-3">
                <span className="text-[11px] text-white/60">{row.label}</span>
                <strong className={`text-[12px] font-bold font-mono ${row.color}`}>{row.val}</strong>
              </div>
            ))}
          </div>

          <button
            onClick={() => showToast("Opening escrow ledger...")}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-white py-2.5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <FileText className="size-3.5" /> View Escrow Ledger
          </button>
        </div>

        {/* COLUMN 3: Pay + Home loan */}
        <div className="space-y-4 sm:space-y-5">
          {/* Payment methods */}
          <div className="space-y-2.5">
            <button
              disabled={actionMutation.isPending || !due}
              onClick={() => actionMutation.mutate("upi")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B7A4B] hover:bg-[#0a6b42] text-white h-12 text-[12px] font-bold tracking-normal whitespace-nowrap transition-all cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CreditCard className="size-4 shrink-0" /> Pay via UPI / Razorpay
            </button>
            <button
              disabled={actionMutation.isPending || !due}
              onClick={() => actionMutation.mutate("neft")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[#111111] h-12 text-[12px] font-bold tracking-normal whitespace-nowrap hover:bg-neutral-50 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Landmark className="size-4 text-[#6B7280] shrink-0" /> Net banking / NEFT / RTGS
            </button>
            {/* <button
              disabled={actionMutation.isPending || !due}
              onClick={() => actionMutation.mutate("emi")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[#111111] h-12 text-[11px] font-bold uppercase tracking-normal whitespace-nowrap hover:bg-neutral-50 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Calculator className="size-4 text-[#6B7280] shrink-0" /> EMI options via partner banks
            </button> */}
          </div>

          {/* Home loan assistance */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
            <div>
              <h3 className="font-sans text-sm font-bold text-[#111111]">Home loan assistance</h3>
              <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                Get pre-approved via our bank partners. Company code: <strong className="text-[#111111] font-mono">GRB-HOMELOAN-2026</strong>
              </p>
            </div>

            <div className="space-y-2.5">
              {homeLoans.map((loan) => (
                <div key={loan.bank} className="flex items-center justify-between gap-2 border-b border-[#F3F4F6] last:border-b-0 pb-2.5 last:pb-0">
                  <div className="flex gap-2.5 min-w-0">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#FAFAF8] text-[#D6A34A] border border-[#E5E7EB]">
                      <Landmark className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#111111] truncate">{loan.bank}</div>
                      <div className="text-[10px] text-[#9CA3AF] truncate">{loan.desc}</div>
                    </div>
                  </div>
                  <strong className="text-xs font-bold text-[#22C55E] font-mono shrink-0">{loan.rate}</strong>
                </div>
              ))}
            </div>

            <button
              onClick={() => showToast("Requesting home loan eligibility check...")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#0B7A4B]/30 bg-white text-xs font-bold text-[#0B7A4B] py-2.5 hover:bg-[#0B7A4B]/5 transition-colors cursor-pointer"
            >
              <Check className="size-3.5" /> Check loan eligibility <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

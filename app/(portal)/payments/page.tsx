"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CreditCard,
  Landmark,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Wallet,
  FileText,
  Flag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import PermissionGate from "@/components/dashboard/PermissionGate";

// Not in PERMISSIONS: the backend hasn't finalized it. Declared here so the
// existing trigger-payment surface stays hidden until it does.
const PAYMENT_TRIGGER = "payment:trigger_request";

type PaymentMilestone = { id: string; label: string; date: string; amount: string; amountInr: number; status: string; certificationNote: string };

// Mirrors GET /projects/:projectId/payments exactly:
// { milestones, paidTotal, scheduleTotal, dueMilestone }
type PaymentsResponse = {
  milestones: PaymentMilestone[];
  paidTotal: number;
  scheduleTotal: number;
  dueMilestone: PaymentMilestone | null;
};

// PermissionGate blocks mounting without payment:view, so a 403 can't reach
// here and any failure is a genuine error.
async function fetchPayments(projectId: string): Promise<PaymentsResponse> {
  const payload = await fetchProjectResource<unknown>(projectId, "payments");
  if (isForbidden(payload)) throw new Error("Unable to load payments");
  return toPaymentsResponse(payload);
}

// Normalizes the flat backend payload, still tolerating the legacy `summary`
// nesting the local repository emits.
function toPaymentsResponse(raw: unknown): PaymentsResponse {
  const root: any = (raw as any)?.data ?? raw ?? {};
  const summary: any = root.summary ?? root;

  const list: any[] = Array.isArray(root)
    ? root
    : root.milestones ?? root.payments ?? root.installments ?? root.items ?? [];

  const milestones: PaymentMilestone[] = list.map((p: any, i: number) => toMilestone(p, i));

  const paidTotal =
    num(summary.paidTotal) ??
    milestones
      .filter((m) => /paid|complete|settled|released/i.test(m.status))
      .reduce((sum, m) => sum + m.amountInr, 0);
  const scheduleTotal =
    num(summary.scheduleTotal) ?? milestones.reduce((sum, m) => sum + m.amountInr, 0);

  const rawDue = summary.dueMilestone ?? summary.due ?? null;

  return {
    milestones,
    paidTotal,
    scheduleTotal,
    dueMilestone: rawDue
      ? toMilestone(rawDue, 0)
      : milestones.find((m) => /due|pending|overdue/i.test(m.status)) ?? null,
  };
}

function toMilestone(p: any, i: number): PaymentMilestone {
  const amountInr = Number(p?.amountInr ?? p?.amount_inr ?? p?.amount ?? 0) || 0;
  return {
    id: String(p?.id ?? `pay-${i}`),
    label: String(p?.label ?? p?.title ?? p?.milestone ?? `Installment ${i + 1}`),
    date: String(p?.date ?? p?.dueDate ?? p?.due_date ?? ""),
    amount: String(p?.amount ?? inrFull(amountInr)),
    amountInr,
    status: String(p?.status ?? "upcoming"),
    certificationNote: String(p?.certificationNote ?? p?.certification_note ?? ""),
  };
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// ₹ with Indian grouping.
function inrFull(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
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

export default function PaymentsPage() {
  return (
    <PermissionGate permission={PERMISSIONS.paymentView} title="Payments">
      <PaymentsContent />
    </PermissionGate>
  );
}

function PaymentsContent() {
  const { projectId, can } = useProjectAccess();
  const [toastText, setToastText] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["payments", projectId],
    queryFn: () => fetchPayments(projectId),
    retry: false,
  });

  // Gated on the unfinalized payment:trigger_request, so it stays hidden.
  const canTriggerPayment = can(PAYMENT_TRIGGER);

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
          <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Loading payments…</span>
        </div>
      </div>
    );
  }

  const milestones = data?.milestones ?? [];
  const due = data?.dueMilestone ?? null;
  const paidTotal = data?.paidTotal ?? 0;
  const scheduleTotal = data?.scheduleTotal ?? 0;

  // Guard the divide: scheduleTotal is 0 until a schedule exists.
  const completionPercentage = scheduleTotal > 0 ? Math.round((paidTotal / scheduleTotal) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#FFFCF6] p-8 space-y-8 font-sans pb-16 text-[#0D0B0E] animate-fadeIn rounded-[24px] border border-black/[0.04]">

      {/* TOAST */}
      {toastText && (
        <div className="fixed top-4 right-4 z-[9999] flex max-w-[340px] items-center gap-3 bg-white/95 backdrop-blur-md text-[#0D0B0E] px-4.5 py-4 rounded-2xl border border-black/[0.05] shadow-[0_20px_50px_rgba(43,18,60,0.06)] animate-fadeIn font-sans">
          <span className="grid size-6 place-items-center rounded-full bg-[#2B123C]/10 text-[#2B123C]">
            <Check className="size-3.5" />
          </span>
          <span className="text-[12.5px] font-bold leading-tight">{toastText}</span>
        </div>
      )}

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <div className="pt-2 pb-4 border-b border-black/[0.04]">
        <h1 className="font-serif font-medium text-[38px] sm:text-[48px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
          Payments
        </h1>
      </div>

      {/* Labels are the response keys verbatim, so the UI matches the API. */}
      <div className="grid gap-6 grid-cols-2 lg:grid-cols-4 w-full">
        {[
          { label: "paidTotal", val: inrFull(paidTotal), icon: Wallet },
          { label: "scheduleTotal", val: inrFull(scheduleTotal), icon: FileText },
          { label: "dueMilestone", val: due ? due.amount : "null", icon: Flag },
          { label: "milestones", val: String(milestones.length), icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-black/[0.05] rounded-[18px] p-5 flex flex-col justify-between min-h-[120px] min-w-0"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-8 rounded-full bg-[#2B123C]/5 text-[#2B123C] flex items-center justify-center shrink-0">
                  <Icon className="size-4.5" />
                </div>
                {/* No uppercase transform: these are literal key names. */}
                <span className="text-[12px] font-mono font-medium tracking-[0.02em] text-[#8B8B8B] truncate block leading-none">
                  {card.label}
                </span>
              </div>
              <strong className="mt-4 font-mono font-semibold tracking-[-0.02em] leading-none block text-[26px] sm:text-[30px] text-[#0D0B0E]">
                {card.val}
              </strong>
            </div>
          );
        })}
      </div>

      {/* ── WORKSPACE ─────────────────────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px]">

        <div className="space-y-8 text-left">

          {/* Progress against the schedule — only meaningful once one exists. */}
          {scheduleTotal > 0 && (
            <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 flex items-center gap-5">
              <div className="relative shrink-0 flex items-center justify-center">
                <ProgressRing percent={completionPercentage} size={76} stroke={6} color="#2B123C" />
                <span className="absolute font-mono text-sm font-semibold text-[#0D0B0E]">{completionPercentage}%</span>
              </div>
              <div>
                <p className="font-mono text-[11px] text-zinc-400 tracking-wide">paidTotal / scheduleTotal</p>
                <p className="font-mono font-semibold text-[24px] tracking-[-0.02em] leading-none mt-1.5">
                  {inrFull(paidTotal)} <span className="text-zinc-300">/</span> {inrFull(scheduleTotal)}
                </p>
              </div>
            </div>
          )}

          {/* Payment schedule */}
          <div className="bg-white border border-black/[0.04] rounded-[24px] p-7 space-y-6">
            <h2 className="font-mono font-medium text-[20px] tracking-[-0.01em] leading-tight text-[#0D0B0E]">
              milestones
            </h2>

            {milestones.length === 0 ? (
              <p className="py-10 text-center font-mono text-[13px] text-zinc-400">[]</p>
            ) : (
              <div className="relative pl-8 space-y-6">
                <div className="absolute top-2.5 bottom-2.5 left-[15px] w-1 bg-zinc-150 rounded" />

                {milestones.map((m, idx) => {
                  const paid = /paid|complete|settled|released/i.test(m.status);
                  const isDue = /due|pending|overdue/i.test(m.status);

                  const dotStyle = paid
                    ? "bg-[#2B123C] border-[#2B123C] text-white"
                    : isDue
                      ? "bg-white border-[#C9A24D] text-[#C9A24D]"
                      : "bg-[#FFFCF6] border-zinc-200 text-zinc-350";
                  const badgeStyle = paid
                    ? "bg-[#2B123C]/10 border-[#2B123C]/20 text-[#2B123C]"
                    : isDue
                      ? "bg-[#C9A24D]/10 border-[#C9A24D]/20 text-[#C9A24D]"
                      : "bg-zinc-50 border-zinc-100 text-zinc-450";
                  const textStyle = paid || isDue ? "text-[#0D0B0E]" : "text-zinc-400";

                  return (
                    <div key={m.id} className="relative">
                      <span className={cn("absolute -left-[30px] top-1 grid size-7 place-items-center rounded-full border-2 z-10", dotStyle)}>
                        {paid ? <Check className="size-3.5" strokeWidth={3} /> : <span className="text-[10px] font-extrabold">{idx + 1}</span>}
                      </span>

                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className={cn("font-serif font-medium text-[16px] sm:text-[18px] tracking-[-0.03em] leading-tight", textStyle)}>
                              {m.label}
                            </h4>
                            <span className={cn("px-2 py-0.5 border text-[9px] font-extrabold uppercase tracking-widest rounded-full leading-none", badgeStyle)}>
                              {m.status}
                            </span>
                          </div>
                          {(m.date || m.certificationNote) && (
                            <p className="text-[10.5px] text-zinc-400 mt-1">
                              {[m.date, m.certificationNote].filter(Boolean).join(" • ")}
                            </p>
                          )}
                        </div>

                        <strong className="text-[16px] font-mono font-semibold tabular-nums tracking-[-0.02em] text-[#0D0B0E]">
                          {m.amount}
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6 self-start lg:sticky lg:top-4 text-left">

          {/* Payment Methods — triggering a payment needs payment:trigger_request,
              which the backend has not finalized. Hidden until it exists. */}
          {canTriggerPayment && (
          <div className="space-y-3.5">
            <h3 className="font-serif font-medium text-[20px] tracking-[-0.03em] leading-tight text-[#0D0B0E]">Select Payment Method</h3>

            <div className="space-y-3">
              {[
                { method: "upi" as const, name: "UPI / Instant Transfer", icon: CreditCard },
                { method: "neft" as const, name: "Net Banking / RTGS / NEFT", icon: Landmark },
                { method: "emi" as const, name: "EMI Financing", icon: Calculator },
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
                    className="bg-white border border-black/[0.04] rounded-2xl p-4.5 hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between group min-w-0"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="grid size-10 place-items-center rounded-xl bg-[#2B123C]/5 text-[#2B123C] shrink-0">
                        <Icon className="size-5" />
                      </span>
                      <p className="text-[13px] font-bold text-[#0D0B0E] leading-tight group-hover:text-[#2B123C] transition-colors">
                        {pm.name}
                      </p>
                    </div>
                    <ChevronRight className="size-4 text-zinc-300 group-hover:text-[#2B123C] shrink-0 transition-colors" />
                  </div>
                );
              })}
            </div>
          </div>
          )}

        </div>

      </div>

    </div>
  );
}

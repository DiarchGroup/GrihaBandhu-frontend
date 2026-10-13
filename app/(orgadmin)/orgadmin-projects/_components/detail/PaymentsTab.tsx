"use client";

import { Fragment, useEffect, useState } from "react";
import { AlertCircle, CreditCard, Loader2, Plus, Receipt } from "lucide-react";
import {
  confirmPaymentIntent,
  fetchProjectPayments,
  type PaymentInstallment,
  type PaymentIntent,
} from "@/lib/projects";
import { inr } from "./data";
import { isBudgetExceededError } from "@/lib/budget-guard";
import { TabSection, GoldButton } from "./shared";
import CreateMilestoneModal from "./CreateMilestoneModal";
import RequestPaymentModal from "./RequestPaymentModal";
import EditMilestoneModal from "./EditMilestoneModal";
import ViewMilestoneModal from "./ViewMilestoneModal";

// A request raised this session. There's no GET for intents, so the only ones
// listed are those created here — the table empties on reload until such an
// endpoint exists.
type PaymentRequest = {
  intentId?: string;
  milestone: string;
  requestedOn: string;
  amount: number;
  method: string;
  confirmed: boolean;
};

const METHOD_LABEL: Record<string, string> = {
  upi: "UPI", neft: "NEFT", emi: "EMI", cash: "Cash",
};

// "12-JUL-2026", matching how the schedule's dates read.
function requestDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "-";
  const month = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
  return `${d.getDate()}-${month}-${d.getFullYear()}`;
}

export default function PaymentsTab({ projectId }: { projectId: string }) {
  const [payments, setPayments] = useState<PaymentInstallment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  // The installment a payment is being requested against; null when closed.
  const [requesting, setRequesting] = useState<PaymentInstallment | null>(null);
  // The installment being edited; null when closed.
  const [editing, setEditing] = useState<PaymentInstallment | null>(null);
  // The installment whose details are open; null when closed.
  const [viewing, setViewing] = useState<PaymentInstallment | null>(null);
  // Requests raised this session, newest first.
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  // Intent id currently being confirmed, so only that row shows a spinner.
  const [confirming, setConfirming] = useState<string | null>(null);
  // Keyed by intent id so the message sits under the row that failed.
  const [confirmError, setConfirmError] = useState<{ intentId: string; message: string; isBudget: boolean } | null>(null);

  // Bumped to refetch after a milestone is created.
  const [reloadKey, setReloadKey] = useState(0);

  // Settling an intent flips its milestone to Paid, so the schedule reloads too.
  async function handleConfirm(intentId: string) {
    if (confirming) return;
    setConfirming(intentId);
    setConfirmError(null);
    try {
      await confirmPaymentIntent(projectId, intentId);
      setRequests((rows) =>
        rows.map((r) => (r.intentId === intentId ? { ...r, confirmed: true } : r))
      );
      setReloadKey((k) => k + 1);
    } catch (e: unknown) {
      setConfirmError({
        intentId,
        message: e instanceof Error ? e.message : "Couldn't confirm payment",
        // The budget guard is a validation the admin can act on, not a failure.
        isBudget: isBudgetExceededError(e),
      });
    } finally {
      setConfirming(null);
    }
  }

  useEffect(() => {
    // Guards against a slow first response resolving after the project changed.
    let active = true;
    setLoading(true);
    setError(null);
    fetchProjectPayments(projectId)
      .then((rows) => { if (active) setPayments(rows); })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : "Couldn't load payments");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, reloadKey]);

  return (
    <div className="flex flex-col gap-5">
    <TabSection
      title="Installments"
      icon={<CreditCard className="size-4" strokeWidth={1.75} />}
      action={
        <GoldButton onClick={() => setFormOpen(true)}>
          <Plus className="size-3.5" strokeWidth={2.5} /> Add Milestone
        </GoldButton>
      }
    >
      {loading ? (
        <Placeholder>
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Loading payments…
          </span>
        </Placeholder>
      ) : error ? (
        <Placeholder tone="error">{error}</Placeholder>
      ) : payments.length === 0 ? (
        <Placeholder>No installments have been scheduled for this project yet.</Placeholder>
      ) : (
      /* Grows with the schedule — no inner scroll. Horizontal overflow only,
         for narrow viewports. */
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full min-w-[780px] table-fixed border-separate border-spacing-0 text-left">
          <colgroup>
            {/* Equal fifths so the columns line up on any width. */}
            {Array.from({ length: 5 }, (_, i) => <col key={i} className="w-1/5" />)}
          </colgroup>
          <thead>
            <tr className="text-[12px] font-semibold text-[#C9A24D]">
              <Th className="rounded-l-xl pl-5">Installments</Th>
              <Th>Due date</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {payments.map((pay, i) => {
              const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
              return (
                <tr key={pay.id ?? i} className="group text-[12.5px]">
                  <Td className={`${cell} pl-5 font-medium text-white`}>{pay.title}</Td>
                  <Td className={`${cell} text-white/55`}>{pay.date}</Td>
                  <Td className={`${cell} font-semibold text-white`}>{inr(pay.amount)}</Td>
                  <Td className={cell}><PaymentBadge status={pay.status} /></Td>
                  <Td className={`${cell} pr-5`}>
                    <div className="flex items-center justify-center gap-2">
                      {/* Only the due installment can be collected on. */}
                      {pay.status === "due" && (
                        <RequestPaymentButton onClick={() => setRequesting(pay)} />
                      )}
                      {/* The id is the PATCH target, so a row without one
                          can't be edited. */}
                      <EditButton
                        onClick={pay.id ? () => setEditing(pay) : undefined}
                        disabled={!pay.id}
                      />
                      <ViewButton onClick={() => setViewing(pay)} />
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </TabSection>

    <TabSection title="Payment request" icon={<Receipt className="size-4" strokeWidth={1.75} />}>
      {requests.length === 0 ? (
        <Placeholder>
          No payment has been requested yet. Use Request Payment on the due installment.
        </Placeholder>
      ) : (
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full min-w-[880px] table-fixed border-separate border-spacing-0 text-left">
          <colgroup>
            {/* Equal sevenths so the columns line up on any width. */}
            {Array.from({ length: 7 }, (_, i) => <col key={i} className="w-1/7" />)}
          </colgroup>
          <thead>
            <tr className="text-[12px] font-semibold text-[#C9A24D]">
              <Th className="rounded-l-xl pl-5">Request ID</Th>
              <Th>Milestone</Th>
              <Th>Requested On</Th>
              <Th>Amount</Th>
              <Th>Method</Th>
              <Th>Status</Th>
              <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req, i) => {
              const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
              const rowError =
                confirmError && confirmError.intentId === req.intentId ? confirmError : null;
              return (
                <Fragment key={req.intentId ?? i}>
                <tr className="group text-[12.5px]">
                  <Td className={`${cell} pl-5 font-mono text-[11.5px] font-medium text-white`}>
                    {req.intentId ?? "-"}
                  </Td>
                  <Td className={`${cell} text-white`}>{req.milestone}</Td>
                  <Td className={`${cell} text-white/55`}>{req.requestedOn}</Td>
                  <Td className={`${cell} font-semibold text-white`}>{inr(req.amount)}</Td>
                  <Td className={`${cell} text-white/55`}>{req.method}</Td>
                  <Td className={cell}>
                    <PaymentBadge status={req.confirmed ? "paid" : "due"} />
                  </Td>
                  <Td className={`${cell} pr-5`}>
                    <div className="flex items-center justify-center">
                      {/* Settled rows have nothing left to confirm, and without
                          an id there's no endpoint to call. */}
                      {req.confirmed ? (
                        <span className="text-[12px] font-semibold text-[#22C55E]">Confirmed</span>
                      ) : (
                        <ConfirmPaymentButton
                          onClick={req.intentId ? () => handleConfirm(req.intentId!) : undefined}
                          disabled={!req.intentId || confirming !== null}
                          busy={confirming === req.intentId}
                        />
                      )}
                    </div>
                  </Td>
                </tr>
                {/* Inline under the offending row. The budget guard reads as a
                    validation the admin can resolve (lower the payment, or raise
                    the budget); anything else stays a plain error. */}
                {rowError && (
                  <tr>
                    <td colSpan={7} className="px-5 pb-2.5 pt-0.5">
                      <p
                        role="alert"
                        className={`flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] font-medium leading-snug ${
                          rowError.isBudget
                            ? "bg-[#C9A24D]/[0.09] text-[#E8C77A] ring-1 ring-inset ring-[#C9A24D]/30"
                            : "bg-[#F87171]/[0.09] text-[#F87171] ring-1 ring-inset ring-[#F87171]/25"
                        }`}
                      >
                        <AlertCircle className="mt-px size-3.5 shrink-0" />
                        <span>
                          {rowError.message}
                          {rowError.isBudget && (
                            <span className="block text-white/55">
                              Lower this payment, or raise the project total budget first.
                            </span>
                          )}
                        </span>
                      </p>
                    </td>
                  </tr>
                )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </TabSection>

    <CreateMilestoneModal
      open={formOpen}
      projectId={projectId}
      onClose={() => setFormOpen(false)}
      onCreated={() => setReloadKey((k) => k + 1)}
    />

    <RequestPaymentModal
      open={requesting !== null}
      projectId={projectId}
      installment={requesting}
      onClose={() => setRequesting(null)}
      // The intent's own fields win; the clicked row fills what the response
      // omits, since it's the milestone the request was raised against.
      onCreated={(intent: PaymentIntent) => {
        const row = requesting;
        setRequests((rows) => [
          {
            intentId: intent.id,
            milestone: row?.title ?? "-",
            requestedOn: requestDate(intent.createdAt),
            amount: intent.amountInr ?? row?.amount ?? 0,
            method: METHOD_LABEL[intent.method ?? ""] ?? (intent.method ?? "-").toUpperCase(),
            confirmed: (intent.status ?? "").toLowerCase() === "paid",
          },
          ...rows,
        ]);
        setReloadKey((k) => k + 1);
      }}
    />

    <EditMilestoneModal
      open={editing !== null}
      projectId={projectId}
      installment={editing}
      onClose={() => setEditing(null)}
      onSaved={() => setReloadKey((k) => k + 1)}
    />

    <ViewMilestoneModal
      open={viewing !== null}
      installment={viewing}
      onClose={() => setViewing(null)}
    />
    </div>
  );
}

// Loading / empty / error body, sized so the card doesn't collapse.
function Placeholder({ children, tone }: { children: React.ReactNode; tone?: "error" }) {
  return (
    <div className={`px-5 pb-8 pt-2 text-center text-[13px] ${tone === "error" ? "text-[#F04438]" : "text-white/45"}`}>
      {children}
    </div>
  );
}

function RequestPaymentButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 shrink-0 items-center rounded-sm bg-[#15803D] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#166F38] cursor-pointer"
    >
      Request Payment
    </button>
  );
}

function EditButton({ onClick, disabled }: { onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 shrink-0 items-center rounded-sm bg-white/[0.06] px-3.5 text-[12px] font-semibold text-white/55 ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.10] hover:text-white/80 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white/[0.06] cursor-pointer"
    >
      Edit
    </button>
  );
}

function ConfirmPaymentButton({ onClick, disabled, busy }: {
  onClick?: () => void; disabled?: boolean; busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm bg-[#15803D] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#166F38] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[#15803D] cursor-pointer"
    >
      {busy && <Loader2 className="size-3.5 animate-spin" />}
      Confirm Payment
    </button>
  );
}

function ViewButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 shrink-0 items-center rounded-sm bg-[#D2B27A] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#C4A166] cursor-pointer"
    >
      View
    </button>
  );
}

function PaymentBadge({ status }: { status: PaymentInstallment["status"] }) {
  const map = {
    paid: { text: "Paid", cls: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/25", dot: "bg-[#22C55E]" },
    due: { text: "Due now", cls: "bg-[#FACC15]/10 text-[#FACC15] ring-[#FACC15]/30", dot: "bg-[#FACC15]" },
    upcoming: { text: "Upcoming", cls: "bg-[#3B82F6]/10 text-[#60A5FA] ring-[#3B82F6]/30", dot: "bg-[#60A5FA]" },
  }[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${map.cls}`}>
      <span className={`size-1.5 rounded-full ${map.dot}`} /> {map.text}
    </span>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-4 align-middle ${className}`}>{children}</td>;
}

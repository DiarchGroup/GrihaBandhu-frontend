"use client";

import { useState } from "react";
import { z } from "zod";
import { Coins, CreditCard, ChevronDown, Landmark, Clock } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { HeroStat } from "@/app/(client-portal)/dashboard/_components/detail/shared";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";

const paymentSummary = z.object({
  scheduleTotal: z.number().finite().nonnegative(),
  paidTotal: z.number().finite().nonnegative(),
  milestones: z.array(z.object({
    id: z.string(), label: z.string(), status: z.string(),
    amount_inr: z.number().finite().nonnegative(),
    date_label: z.string().nullish(),
    certification_note: z.string().nullish(),
    sort_order: z.number().optional(),
  })),
});
type Summary = z.infer<typeof paymentSummary>;
type Milestone = Summary["milestones"][number];
const num = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const inr = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

function StatusPill({ status }: { status: string }) {
  const paid = status === "Paid";
  const due = status === "Due";
  const color = paid ? "#4ADE80" : due ? "#FACC15" : "#60A5FA";
  return (
    <span
      className="inline-flex shrink-0 items-center whitespace-nowrap text-[15px] font-semibold"
      style={{ color }}
    >
      {due ? "Due now" : status}
    </span>
  );
}

// Keep schedule details available by keyboard as well as pointer.
function MilestoneRow({
  ms,
  index,
  last,
}: {
  ms: Milestone;
  index: number;
  last: boolean;
}) {
  const [open, setOpen] = useState(false);

  const status = ms?.status ?? "Locked";
  const paid = status === "Paid";
  const due = status === "Due";
  const amount = num(ms.amount_inr);
  const date = ms.date_label;
  const note = ms.certification_note;

  const details: { label: string; value: string }[] = [];
  if (date) details.push({ label: "Schedule", value: date });
  if (amount !== null) details.push({ label: "Amount", value: inr(amount) });
  details.push({ label: "Status", value: status });
  details.push({ label: "Sequence", value: `Milestone ${ms?.sort_order ?? index + 1}` });
  if (note) details.push({ label: "Project team note", value: note });

  return (
    <div className="relative pl-14">
      {!last && (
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
          className="relative w-full text-left p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
        >
          <div className="min-w-0 flex-1 sm:max-w-[42%]">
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

          {/* Absolute, so the label block's width can't shift it off-centre. */}
          <span className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 sm:flex">
            <StatusPill status={status} />
          </span>
          <span className="flex sm:hidden">
            <StatusPill status={status} />
          </span>

          <div className="flex items-center gap-4 shrink-0">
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

          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentsPage() {
  const { projectId, can } = useProjectAccess();
  const query = useQuery({
    queryKey: ["payments", projectId],
    queryFn: async () => {
      const result = await fetchProjectResource<unknown>(projectId, "payments");
      return isForbidden(result) ? result : paymentSummary.parse(result);
    },
    enabled: !!projectId && can(PERMISSIONS.paymentView),
    retry: false,
  });
  const data = query.data && !isForbidden(query.data) ? query.data : null;
  const milestones = Array.isArray(data?.milestones) ? data.milestones : [];
  const scheduleTotal = num(data?.scheduleTotal);
  const paidTotal = num(data?.paidTotal);
  const scheduleLabel = scheduleTotal === null ? "--" : inr(scheduleTotal);
  const paidLabel = paidTotal === null ? "--" : inr(paidTotal);
  const balance = scheduleTotal !== null && paidTotal !== null ? Math.max(0, scheduleTotal - paidTotal) : null;
  const paidCount = milestones.filter(m => m.status === "Paid").length;
  const dueMilestone = milestones.find(m => m.status === "Due");
  const paidPercent = scheduleTotal !== null && scheduleTotal > 0 && paidTotal !== null
    ? Math.min(100, Math.max(0, paidTotal / scheduleTotal * 100)) : null;

  return (
    <PermissionGate permission={PERMISSIONS.paymentView} title="Payments">
      <DemoRestrictedGate title="Payments">
        <div className="-mx-4 -mt-6 -mb-12 min-h-screen sm:-mx-8 bg-black p-3 sm:p-5 font-sans text-white selection:bg-[#C9A24D] selection:text-black">
          <div className="max-w-[1400px] mx-auto w-full space-y-5 sm:space-y-8">
        <div className="relative rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          <PageHeader
            dark
            className="pb-0 mb-0 border-b-0"
            title="Payments"
            kpis={
              <>
                <HeroStat
                  label="Scheduled total"
                  value={scheduleTotal === null ? "--" : scheduleLabel}
                  compact
                  image="/customer/card-holder.webp"
                  imageClassName="scale-[1.05] translate-y-1.5"
                />
                <HeroStat
                  label="Recorded paid"
                  value={paidTotal === null ? "--" : paidLabel}
                  compact
                  image="/customer/cash-envelope.webp"
                />
                <HeroStat
                  label="Scheduled balance"
                  value={balance === null ? "--" : inr(balance)}
                  compact
                  image="/customer/payment-cards.webp"
                  imageClassName="scale-[0.95] translate-y-1.5"
                />
                <HeroStat
                  label="Milestones settled"
                  value={milestones.length === 0 ? "--" : `${paidCount}/${milestones.length}`}
                  image="/customer/payment-health.webp"
                  imageClassName="scale-[0.95] translate-y-1.5"
                />
              </>
            }
          />
        </div>


        {query.isPending && <p role="status" className="rounded-2xl border border-[#C9923B]/40 bg-[#121214] p-6">Loading recorded payments…</p>}
        {query.isError && <p role="alert" className="rounded-2xl border border-[#C9923B]/40 bg-[#121214] p-6">Recorded payments could not be loaded. <button onClick={() => query.refetch()} className="underline text-[#E5C158] focus-visible:outline-2">Retry</button></p>}
        {data && <>

        <div className="grid lg:grid-cols-3 gap-5 rounded-[32px] border border-[#C9923B]/80 bg-[#0B0B0C] p-4 sm:p-5 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_90px_-20px_rgba(201,146,59,0.22)]">
          <section className="lg:col-span-2 bg-[#161617] rounded-[24px] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="flex items-center gap-2.5 text-white/85"><Landmark className="size-4 text-[#C9A24D]" />Scheduled balance</h2>
              <p className="font-serif text-[34px] tabular-nums">{balance === null ? "--" : inr(balance)}</p>
            </div>
            <p className="text-sm text-white/55 mt-3">Scheduled total less recorded payments. This is not a bank or escrow balance.</p>
            <div className="grid sm:grid-cols-2 gap-4 mt-7">
              <div className="bg-[#0E0E0F] border border-[#C9923B]/45 rounded-[18px] p-5">
                <h3 className="text-sm text-white/70 mb-2">Next due milestone</h3>
                <p className="font-serif text-[24px] text-[#E5C158]">{dueMilestone ? inr(dueMilestone.amount_inr) : "--"}</p>
                <p className="text-sm text-white/55 mt-3">{dueMilestone?.label ?? "No milestone marked due"}</p>
              </div>
              <div className="bg-[#0E0E0F] border border-[#C9923B]/45 rounded-[18px] p-5">
                <h3 className="text-sm text-white/70 mb-2">Recorded paid</h3>
                <p className="font-serif text-[24px]">{paidLabel}</p>
                {paidPercent !== null && <>
                  <div role="progressbar" aria-label="Recorded paid share of schedule" aria-valuenow={Math.round(paidPercent)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 bg-white/10 rounded-full mt-4 overflow-hidden">
                    <div className="h-full bg-[#C9A24D] rounded-full" style={{ width: `${paidPercent}%` }} />
                  </div>
                  <p className="text-xs text-white/55 mt-3">{Math.round(paidPercent)}% of scheduled total</p>
                </>}
              </div>
            </div>
          </section>
          <section className="bg-[#161617] rounded-[24px] p-5 sm:p-7 flex flex-col justify-center">
            <Clock className="size-6 text-[#C9A24D] mb-4" />
            <h2 className="font-serif text-2xl mb-3">Payment confirmation</h2>
            <p className="text-sm text-white/65 leading-relaxed">Payments are recorded and confirmed manually by the project team. Contact your project team to arrange a payment or confirm a receipt.</p>
            <p className="text-sm text-[#E5C158] mt-4">Online checkout is currently unavailable.</p>
          </section>
        </div>
        <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-4 sm:p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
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
                  key={ms.id}
                  ms={ms}
                  index={i}
                  last={i === milestones.length - 1}

                />
              ))}
            </div>
          )}
        </div>

        </>}
          </div>
        </div>
      </DemoRestrictedGate>
    </PermissionGate>
  );
}

"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, FileSignature, Map as Flag, Lock, Wallet } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Milestone } from "./data";
import { inr } from "./data";
import { EmptyState } from "./shared";
import { cn } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden, type Forbidden } from "@/lib/client/project-data";

// GET /api/v1/projects/{projectId}/payments — milestone statuses are
// "Paid" | "Due" | "Locked".
type PaymentMilestone = {
  id?: string;
  label?: string | null;
  date?: string | null;
  dateLabel?: string | null;
  date_label?: string | null;
  amountInr?: number | null;
  amount_inr?: number | null;
  amount?: string | null;
  status?: string | null;
  certificationNote?: string | null;
  certification_note?: string | null;
};

export default function MilestonesTab({
  milestones,
  projectId,
}: {
  milestones: Milestone[];
  projectId: string;
}) {
  return (
    <div className="space-y-8">
      <PaymentMilestones projectId={projectId} />
      <ScheduleMilestones milestones={milestones} />
    </div>
  );
}

function PaymentMilestones({ projectId }: { projectId: string }) {
  const { can } = useProjectAccess();
  const canView = can(PERMISSIONS.paymentView);

  const { data, isLoading } = useQuery<any | Forbidden>({
    queryKey: ["project-payments", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, "payments"),
    enabled: canView && !!projectId,
    retry: false,
  });

  // Hidden rather than errored when the permission is missing — same rule the
  // payments page uses.
  if (!canView || isLoading || !data || isForbidden(data)) return null;

  const root = (data as any)?.data ?? data;
  const rows: PaymentMilestone[] = Array.isArray(root?.milestones) ? root.milestones : [];
  if (rows.length === 0) return null;

  const paid = rows.filter((r) => r.status === "Paid").length;
  const total = rows.reduce((sum, r) => sum + (r.amountInr ?? r.amount_inr ?? 0), 0);

  return (
    <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center text-[#2B0A45] shadow-sm">
            <Wallet className="size-4" />
          </div>
          <h2 className="font-header text-[28px] tracking-tight text-[#0D0B0E]">Payment Milestones</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-widest rounded-full border border-purple-100">
            {paid}/{rows.length} Settled
          </span>
          {total > 0 && (
            <span className="px-3 py-1 bg-[#FCFAF6] text-[#65606B] text-[10px] font-bold uppercase tracking-widest rounded-full border border-[#ECE6DD] tabular-nums">
              {inr(total)}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {rows.map((row, i) => (
          <PaymentMilestoneRow key={row.id ?? i} row={row} index={i} />
        ))}
      </div>
    </div>
  );
}

function PaymentMilestoneRow({ row, index }: { row: PaymentMilestone; index: number }) {
  const [open, setOpen] = useState(false);

  const status = row.status ?? "Locked";
  const paid = status === "Paid";
  const due = status === "Due";
  const amount = amountOf(row);
  const date = dateOf(row);
  const note = noteOf(row);

  const details: { label: string; value: string }[] = [];
  if (date) details.push({ label: "Schedule", value: date });
  if (amount) details.push({ label: "Amount", value: amount });
  details.push({ label: "Status", value: status });
  details.push({
    label: "Stage",
    value: `${index + 1} of the payment schedule`,
  });
  if (note) details.push({ label: "Certification", value: note });

  return (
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
            {row.label ?? "Milestone"}
          </h4>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
            {amount && (
              <p className="font-serif text-[20px] leading-none tabular-nums text-[#0D0B0E]">
                {amount}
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
              {paid ? <CheckCircle2 className="size-3" /> : !due ? <Lock className="size-3" /> : null}
              {status}
            </span>
          </div>
          <ChevronDown
            className={cn(
              "size-4 text-[#8F8A94] shrink-0 transition-transform duration-300",
              open && "rotate-180"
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
  );
}

// The backend mixes casings across endpoints (schedule sends date_label), so
// read both rather than silently dropping the field.
function amountOf(row: PaymentMilestone): string | null {
  const n = row.amountInr ?? row.amount_inr;
  if (typeof n === "number" && Number.isFinite(n)) return inr(n);
  return typeof row.amount === "string" && row.amount.trim() !== "" ? row.amount : null;
}

function dateOf(row: PaymentMilestone): string | null {
  const v = row.date ?? row.dateLabel ?? row.date_label;
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

function noteOf(row: PaymentMilestone): string | null {
  const v = row.certificationNote ?? row.certification_note;
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

function ScheduleMilestones({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return (
      <EmptyState
        icon={<Flag className="size-6" />}
        message="No milestones have been created for this project yet."
        action={
          <button className="h-10 px-6 mt-2 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] text-[#0D0B0E] text-[12px] font-bold hover:bg-[#2B0A45] hover:text-white transition-all shadow-sm">
            + Add Milestone
          </button>
        }
      />
    );
  }

  return (
    <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between mb-8">
        <h2 className="font-header text-[28px] tracking-tight text-[#0D0B0E]">Construction Milestones</h2>
        <div className="flex gap-2">
          {milestones.filter(m => m.status === 'completed').length > 0 && (
            <span className="px-3 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-widest rounded-full border border-purple-100">
              {milestones.filter(m => m.status === 'completed').length} Completed
            </span>
          )}
          {milestones.filter(m => m.status === 'in-progress').length > 0 && (
             <span className="px-3 py-1 bg-yellow-50 text-yellow-700 text-[10px] font-bold uppercase tracking-widest rounded-full border border-yellow-100">
               {milestones.filter(m => m.status === 'in-progress').length} In Progress
             </span>
          )}
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-[27px] top-4 bottom-4 w-[2px] bg-zinc-100" />
        <div className="space-y-8">
          {milestones.map((ms, i) => (
            <MilestoneRow key={i} ms={ms} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

function MilestoneRow({ ms, index }: { ms: Milestone; index: number }) {
  const done = ms.status === "completed";
  const active = ms.status === "in-progress";
  
  return (
    <div className="relative pl-16 group">
      <div className={cn("absolute left-5 top-1.5 size-4 rounded-full border-2 z-10 bg-white transition-all", 
        done ? "border-purple-500 bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]" : 
        active ? "border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]" : 
        "border-zinc-300"
      )} />

      <div className="bg-white border border-[#ECE6DD] rounded-[24px] p-5 shadow-sm group-hover:shadow-md group-hover:border-[#D0C9D6] transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-1">Stage {(index + 1).toString().padStart(2, '0')} • {done ? "Finished on" : "Target"} {ms.date}</p>
          <h4 className={cn("font-header text-[20px] leading-tight", !done && !active ? "text-zinc-400" : "text-[#0D0B0E]")}>{ms.title}</h4>
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#65606B]">
              <CheckCircle2 className={cn("size-3.5", done ? "text-purple-500" : "text-zinc-300")} /> Engineer Sign-off
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#65606B]">
              <FileSignature className={cn("size-3.5", done ? "text-purple-500" : "text-zinc-300")} /> Inspection Report
            </div>
          </div>
        </div>
        
        <div className="text-right shrink-0">
          <span className={cn("inline-flex px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full border",
            done ? "bg-purple-50 text-purple-700 border-purple-200" :
            active ? "bg-yellow-50 text-yellow-700 border-yellow-200" :
            "bg-zinc-50 text-zinc-500 border-zinc-200"
          )}>
            {done ? "Completed" : active ? "In Progress" : "Pending"}
          </span>
        </div>
      </div>
    </div>
  );
}

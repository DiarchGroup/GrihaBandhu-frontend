"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Maximize2,
  Ruler,
  ShieldAlert,
  SquareStack,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlannerPlan } from "../lib/api";
import {
  fetchPlannerFeasibility,
  type FeasibilityCheck,
  type PlannerFeasibility,
} from "../lib/feasibility";
import { HouseModel3D } from "./house-model-3d";

const VERDICT = {
  feasible: {
    label: "Fits your plot",
    tone: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
  },
  review: {
    label: "Needs a closer look",
    tone: "text-amber-200 border-amber-300/30 bg-amber-300/10",
  },
  "not-feasible": {
    label: "Won't fit as planned",
    tone: "text-rose-300 border-rose-400/30 bg-rose-400/10",
  },
} as const;

const PHASE_COLORS = ["#6B7280", "#8B6F3A", "#C9A24D", "#D9B970", "#E8CD96"];

// The report is derived from the plan's rooms, so the plan's room list is the
// cache key: a regenerated or revised plan refetches, an unchanged one does not.
function planSignature(plan: PlannerPlan): string {
  return [plan.floors.join("|"), ...plan.rooms.map((r) => `${r.floor}:${r.name}:${r.size}`)].join(";");
}

export function FeasibilityPanel({
  projectId,
  sessionId,
  plan,
}: {
  projectId: string;
  sessionId: string | null;
  plan: PlannerPlan;
}) {
  const enabled = !!projectId && !!sessionId && plan.rooms.length > 0;
  const query = useQuery({
    queryKey: ["planner-feasibility", projectId, sessionId, planSignature(plan)],
    queryFn: () => fetchPlannerFeasibility(projectId, sessionId as string),
    enabled,
    staleTime: Infinity,
    retry: 1,
  });

  if (!enabled) return null;

  return (
    <section className="space-y-6" aria-labelledby="feasibility-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="feasibility-heading" className="text-[18px] font-bold tracking-tight text-white">
            3D model &amp; feasibility
          </h3>
          <p className="mt-1 text-[13px] text-white/50">
            See your home in 3D and check it against the plot before you spend on drawings.
          </p>
        </div>
        {query.data && (
          <span
            className={cn(
              "rounded-full border px-3 py-1 text-[12px] font-bold uppercase tracking-wider",
              VERDICT[query.data.verdict].tone,
            )}
          >
            {VERDICT[query.data.verdict].label}
          </span>
        )}
      </div>

      {query.isPending ? (
        <div className="flex items-center gap-2 rounded-2xl border border-white/5 bg-[#121214]/60 p-6 text-[13px] text-white/60">
          <Loader2 className="size-4 animate-spin" /> Checking your plan against the plot…
        </div>
      ) : query.isError || !query.data ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/5 bg-[#121214]/60 p-6 text-[13px] text-white/60">
          <span>
            {query.error instanceof Error
              ? query.error.message
              : "The feasibility check is not available for this plan."}
          </span>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="rounded-full border border-white/10 px-4 py-1.5 text-[12px] font-semibold text-white/80 hover:text-white cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : (
        <FeasibilityReport report={query.data} />
      )}
    </section>
  );
}

export function FeasibilityReport({ report }: { report: PlannerFeasibility }) {
  return (
    <div className="space-y-6">
      {report.floors.some((f) => f.rooms.length > 0) && (
        <HouseModel3D
          floors={report.floors}
          plotWidth={report.plot.widthFt}
          plotDepth={report.plot.depthFt}
        />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          icon={<Ruler className="size-4" />}
          label="Plot"
          value={`${fmt(report.plot.areaSqft)} sq ft`}
          hint={`${report.plot.widthFt} × ${report.plot.depthFt} ft${report.plot.assumed ? " (assumed)" : ""}`}
        />
        <Metric
          icon={<SquareStack className="size-4" />}
          label="Built-up area"
          value={`${fmt(report.totals.builtUpAreaSqft)} sq ft`}
          hint={`${fmt(report.totals.carpetAreaSqft)} sq ft carpet`}
        />
        <Gauge
          icon={<Maximize2 className="size-4" />}
          label="Ground coverage"
          value={report.groundCoveragePct}
          limit={report.limits.maxGroundCoveragePct}
          format={(v) => `${v}%`}
        />
        <Gauge
          icon={<Maximize2 className="size-4" />}
          label="FAR"
          value={report.far}
          limit={report.limits.maxFar}
          format={(v) => v.toFixed(2)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/5 bg-[#121214]/60 p-5 sm:p-6">
          <h4 className="mb-4 text-[13px] font-bold uppercase tracking-widest text-white/50">Checks</h4>
          <ul className="space-y-4">
            {report.checks.map((check, i) => (
              <CheckRow key={i} check={check} />
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#121214]/60 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="text-[13px] font-bold uppercase tracking-widest text-white/50">Build timeline</h4>
            <span className="flex items-center gap-1.5 text-[15px] font-bold text-white">
              <CalendarClock className="size-4 text-[#C9A24D]" /> ~{report.timeline.months} months
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/5">
            {report.timeline.phases.map((p, i) => (
              <div
                key={p.name}
                title={`${p.name}: ${p.months} months`}
                style={{ flexGrow: p.months, background: PHASE_COLORS[i % PHASE_COLORS.length] }}
              />
            ))}
          </div>
          <ul className="mt-4 space-y-2">
            {report.timeline.phases.map((p, i) => (
              <li key={p.name} className="flex items-center gap-2 text-[13px] text-white/70">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: PHASE_COLORS[i % PHASE_COLORS.length] }} />
                <span className="flex-1">{p.name}</span>
                <span className="font-mono text-white/50">{p.months} mo</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/5 bg-[#121214]/60">
        <table className="w-full text-left text-[13px]">
          <thead className="text-[11px] uppercase tracking-widest text-white/40">
            <tr>
              <th className="px-3 py-3 sm:px-5 font-bold">Floor</th>
              <th className="px-3 py-3 sm:px-5 font-bold text-right">Carpet</th>
              <th className="px-3 py-3 sm:px-5 font-bold text-right">Built-up</th>
              <th className="px-3 py-3 sm:px-5 font-bold text-right">Open-air</th>
            </tr>
          </thead>
          <tbody>
            {report.floors.map((f) => (
              <tr key={f.floor} className="border-t border-white/5 text-white/80">
                <td className="px-3 py-3 sm:px-5 font-semibold">{f.floor}</td>
                <td className="px-3 py-3 sm:px-5 text-right font-mono">{fmt(f.carpetAreaSqft)}</td>
                <td className="px-3 py-3 sm:px-5 text-right font-mono">{fmt(f.builtUpAreaSqft)}</td>
                <td className="px-3 py-3 sm:px-5 text-right font-mono">{f.openAreaSqft ? fmt(f.openAreaSqft) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-white/5 px-3 py-3 sm:px-5 text-[11px] text-white/40">All areas in sq ft.</p>
      </div>

      {report.disclaimer && (
        <p className="text-[12px] leading-relaxed text-white/40">{report.disclaimer}</p>
      )}
    </div>
  );
}

function Metric({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-[#121214]/60 p-4">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/40">
        <span className="text-[#C9A24D]">{icon}</span> {label}
      </div>
      <div className="text-[20px] font-bold tracking-tight text-white">{value}</div>
      <div className="mt-0.5 text-[12px] text-white/50">{hint}</div>
    </div>
  );
}

function Gauge({
  icon,
  label,
  value,
  limit,
  format,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  limit: number;
  format: (v: number) => string;
}) {
  const over = limit > 0 && value > limit;
  const pct = limit > 0 ? Math.min(100, (value / limit) * 100) : 0;
  return (
    <div className="rounded-2xl border border-white/5 bg-[#121214]/60 p-4">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/40">
        <span className="text-[#C9A24D]">{icon}</span> {label}
      </div>
      <div className={cn("text-[20px] font-bold tracking-tight", over ? "text-amber-200" : "text-white")}>
        {format(value)}
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={cn("h-full rounded-full", over ? "bg-amber-300" : "bg-[#C9A24D]")}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1 text-[12px] text-white/50">Typical limit {format(limit)}</div>
    </div>
  );
}

function CheckRow({ check }: { check: FeasibilityCheck }) {
  const Icon = check.level === "ok" ? CheckCircle2 : check.level === "warn" ? AlertTriangle : ShieldAlert;
  const color =
    check.level === "ok" ? "text-emerald-300" : check.level === "warn" ? "text-amber-200" : "text-rose-300";
  return (
    <li className="flex items-start gap-3">
      <Icon className={cn("mt-0.5 size-4 shrink-0", color)} aria-hidden />
      <div>
        <p className="text-[14px] font-semibold text-white">
          <span className="sr-only">{check.level === "ok" ? "OK: " : check.level === "warn" ? "Warning: " : "Problem: "}</span>
          {check.title}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-white/60">{check.detail}</p>
      </div>
    </li>
  );
}

function fmt(n: number): string {
  return Math.round(n).toLocaleString("en-IN");
}

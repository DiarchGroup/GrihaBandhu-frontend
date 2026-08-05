"use client";

import type { ReactElement } from "react";
import React from "react";
import { BarChart3, Layout, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlannerPlan, PlannerRoom } from "../lib/api";

// Every field here is backed by the contract. There is no energy score, no LEED
// rating and no cost breakdown, because the API returns none — a placeholder
// number would read as a measurement.
export function PlanSummary({ plan }: { plan: PlannerPlan }) {
  const byFloor = groupByFloor(plan.rooms);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {plan.estimatedCost && (
          <KpiCard
            icon={<BarChart3 className="text-[#D4A34A]" />}
            label="Estimated cost"
            value={plan.estimatedCost}
          />
        )}
        {plan.vastuScore && (
          <KpiCard
            icon={<Shield className="text-[#2B0A45]" />}
            label="Vastu"
            value={plan.vastuScore}
          />
        )}
        {plan.rooms.length > 0 && (
          <KpiCard
            icon={<Layout className="text-[#2B0A45]" />}
            label="Rooms"
            value={String(plan.rooms.length)}
          />
        )}
      </div>

      {plan.summary && (
        <p className="text-[14px] leading-relaxed text-[#374151] whitespace-pre-line">
          {plan.summary}
        </p>
      )}

      {byFloor.length > 0 && (
        <div className="bg-white rounded-[24px] border border-[#ECE6DD] shadow-sm overflow-hidden">
          <h3 className="px-5 py-3.5 text-[11px] font-extrabold uppercase tracking-widest text-zinc-400 font-mono border-b border-[#ECE6DD]">
            Rooms
          </h3>
          <div className="divide-y divide-[#F2EEE7]">
            {byFloor.map(([floor, rooms]) => (
              <div key={floor} className="px-5 py-4">
                {floor && (
                  <p className="text-[12px] font-bold text-[#2B0A45] mb-2">{floor}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {rooms.map((room, index) => (
                    <span
                      key={`${room.name}-${index}`}
                      className="inline-flex items-baseline gap-1.5 rounded-full bg-[#FAF8F4] border border-[#ECE6DD] px-3 py-1.5"
                    >
                      <span className="text-[12.5px] font-semibold text-[#111827]">
                        {room.name || "Room"}
                      </span>
                      {room.size && (
                        <span className="text-[11.5px] text-zinc-500">{room.size}</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {plan.extraInfo && (
        <div className="bg-white rounded-[24px] border border-[#ECE6DD] shadow-sm p-5">
          <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-zinc-400 font-mono mb-2.5">
            Notes
          </h3>
          <p className="text-[13.5px] leading-relaxed text-[#374151] whitespace-pre-line">
            {plan.extraInfo}
          </p>
        </div>
      )}

      {plan.nextStep && (
        // Advisory free text from the model, labelled as such — not a status.
        <div className="rounded-[20px] border border-[#D4A34A]/40 bg-[#FFFBF2] p-4">
          <p className="text-[10.5px] font-extrabold uppercase tracking-widest text-[#9A7420] font-mono mb-1.5">
            Suggested next step
          </p>
          <p className="text-[13.5px] leading-relaxed text-[#5C4715] whitespace-pre-line">
            {plan.nextStep}
          </p>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
}: {
  // Typed for the cloneElement below, which needs to know className exists.
  icon: ReactElement<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white rounded-[16px] p-3.5 border border-[#ECE6DD] shadow-sm flex items-center gap-3 ai-card">
      <div className="size-9 rounded-full bg-zinc-50 flex items-center justify-center shrink-0">
        {React.cloneElement(icon, {
          className: cn(icon.props.className, "size-4"),
        })}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-0.5">
          {label}
        </p>
        <p className="text-[15px] font-semibold text-[#111827] truncate">{value}</p>
      </div>
    </div>
  );
}

function groupByFloor(rooms: PlannerRoom[]): Array<[string, PlannerRoom[]]> {
  const groups = new Map<string, PlannerRoom[]>();
  for (const room of rooms) {
    const key = room.floor || "";
    const existing = groups.get(key);
    if (existing) existing.push(room);
    else groups.set(key, [room]);
  }
  return [...groups.entries()];
}

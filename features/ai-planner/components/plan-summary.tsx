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
            icon={<Shield className="text-[#C9A24D]" />}
            label="Vastu"
            value={plan.vastuScore}
          />
        )}
        {plan.rooms.length > 0 && (
          <KpiCard
            icon={<Layout className="text-[#C9A24D]" />}
            label="Rooms"
            value={String(plan.rooms.length)}
          />
        )}
      </div>

      {plan.summary && (
        <p className="text-[14px] leading-relaxed text-white/70 whitespace-pre-line">
          {plan.summary}
        </p>
      )}

      {byFloor.length > 0 && (
        <div className="bg-[#121214] rounded-[24px] border border-[#C9923B]/45 overflow-hidden">
          {/* Inline, not a utility class: `.dashboard-portal h1,h2,h3,h4` sets a
              dark ink colour and outranks a single Tailwind class. */}
          <h3
            className="px-5 py-3.5 text-[11px] font-extrabold uppercase tracking-widest font-mono border-b border-white/[0.07]"
            style={{ color: "rgba(255,255,255,0.45)" }}
          >
            Rooms
          </h3>
          <div className="divide-y divide-[#F2EEE7]">
            {byFloor.map(([floor, rooms]) => (
              <div key={floor} className="px-5 py-4">
                {floor && (
                  <p className="text-[12px] font-bold text-[#C9A24D] mb-2">{floor}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {rooms.map((room, index) => (
                    <span
                      key={`${room.name}-${index}`}
                      className="inline-flex items-baseline gap-1.5 rounded-full bg-[#241E12] border border-[#C9923B]/40 px-3 py-1.5"
                    >
                      <span className="text-[12.5px] font-semibold text-[#C9A24D]">
                        {room.name || "Room"}
                      </span>
                      {room.size && (
                        <span className="text-[11.5px] text-white/50">{room.size}</span>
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
        <div className="bg-[#121214] rounded-[24px] border border-[#C9923B]/45 p-5">
          {/* Inline for the same specificity reason as the Rooms heading above. */}
          <h3
            className="text-[11px] font-extrabold uppercase tracking-widest font-mono mb-2.5"
            style={{ color: "rgba(255,255,255,0.45)" }}
          >
            Notes
          </h3>
          <p className="text-[13.5px] leading-relaxed text-white/70 whitespace-pre-line">
            {plan.extraInfo}
          </p>
        </div>
      )}

      {plan.nextStep && (
        // Advisory free text from the model, labelled as such — not a status.
        <div className="rounded-[20px] border border-[#C9923B]/45 bg-[#241E12] p-4">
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
    <div className="bg-[#121214] rounded-[16px] p-3.5 border border-[#C9923B]/45 flex items-center gap-3">
      <div className="size-9 rounded-full bg-zinc-50 flex items-center justify-center shrink-0">
        {React.cloneElement(icon, {
          className: cn(icon.props.className, "size-4"),
        })}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-white/45 mb-0.5">
          {label}
        </p>
        <p className="text-[15px] font-semibold text-[#C9A24D] truncate">{value}</p>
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

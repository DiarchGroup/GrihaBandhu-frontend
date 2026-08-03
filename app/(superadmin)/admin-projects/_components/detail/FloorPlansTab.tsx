"use client";

import { useState } from "react";
import { Ruler, Upload, Download, Eye } from "lucide-react";
import type { FloorPlan } from "./data";
import { TabSection, GoldButton } from "./shared";

const STATUS_TONE: Record<FloorPlan["status"], string> = {
  Approved: "bg-[#22C55E]/12 text-[#4ADE80] ring-[#22C55E]/30",
  "In Review": "bg-[#C9A24D]/12 text-[#E5C158] ring-[#C9A24D]/30",
  Pending: "bg-white/[0.06] text-white/60 ring-white/[0.12]",
};

export default function FloorPlansTab({ plans }: { plans: FloorPlan[] }) {
  const [filter, setFilter] = useState<FloorPlan["status"] | null>(null);

  const chips = [
    { key: null as FloorPlan["status"] | null, label: "All", count: plans.length },
    ...(["Approved", "In Review", "Pending"] as const).map((s) => ({
      key: s,
      label: s,
      count: plans.filter((p) => p.status === s).length,
    })),
  ];

  const visible = filter ? plans.filter((p) => p.status === filter) : plans;

  return (
    <TabSection
      title="Floor Plans"
      icon={<Ruler className="size-4" strokeWidth={1.75} />}
      action={
        <GoldButton onClick={() => alert("Upload drawing — wire this to your file storage.")}>
          <Upload className="size-3.5" strokeWidth={2} /> Upload drawing
        </GoldButton>
      }
    >
      <div className="flex flex-wrap items-center gap-2 px-5">
        {chips.map((c) => {
          const active = filter === c.key;
          return (
            <button
              key={c.key ?? "all"}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "border-[#C9A24D]/60 bg-[#241E12] text-[#C9A24D]"
                  : "border-white/[0.09] bg-[#161514] text-white/60 hover:bg-[#1B1A19] hover:text-white"
              }`}
            >
              {c.label} ({c.count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((plan, i) => (
          <PlanCard key={i} plan={plan} />
        ))}
      </div>
    </TabSection>
  );
}

function PlanCard({ plan }: { plan: FloorPlan }) {
  return (
    <article className="group overflow-hidden rounded-xl border border-white/[0.07] bg-[#131211] transition-colors hover:border-[#C9A24D]/35">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#0D0C0B]">
        <img
          src={plan.image}
          alt={plan.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset backdrop-blur-sm ${STATUS_TONE[plan.status]}`}
        >
          {plan.status}
        </span>
      </div>

      <div className="px-4 py-3.5">
        <p className="truncate text-[13.5px] font-bold text-white">{plan.title}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-white/45">{plan.sub}</p>
        <p className="mt-2 text-[11.5px] text-white/40">{plan.rev} · {plan.date}</p>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => alert(`Preview "${plan.title}" — wire this to your drawing viewer.`)}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] text-[12px] font-semibold text-white/75 transition-colors hover:bg-white/[0.10] hover:text-white cursor-pointer"
          >
            <Eye className="size-3.5" strokeWidth={1.75} /> Preview
          </button>
          <button
            type="button"
            aria-label={`Download ${plan.title}`}
            onClick={() => alert(`Download "${plan.title}" — wire this to your file storage.`)}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.06] hover:text-[#C9A24D] cursor-pointer"
          >
            <Download className="size-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

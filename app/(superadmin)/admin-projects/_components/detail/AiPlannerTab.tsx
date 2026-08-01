"use client";

import { useState } from "react";
import { Sparkles, AlertTriangle, TrendingUp, Info, RefreshCw } from "lucide-react";
import type { PlannerSuggestion } from "./data";
import { TabSection, GoldButton } from "./shared";

// `fill` tints the icon tile; `chip` adds the ring for the inline badge.
const TONE = {
  risk: { fill: "bg-[#F04438]/12 text-[#F87171]", chip: "ring-[#F04438]/30", icon: AlertTriangle, label: "Risk" },
  opportunity: { fill: "bg-[#22C55E]/12 text-[#4ADE80]", chip: "ring-[#22C55E]/30", icon: TrendingUp, label: "Opportunity" },
  info: { fill: "bg-[#C9A24D]/12 text-[#E5C158]", chip: "ring-[#C9A24D]/30", icon: Info, label: "Insight" },
} as const;

export default function AiPlannerTab({
  suggestions,
  progress,
}: {
  suggestions: PlannerSuggestion[];
  progress: number;
}) {
  const [filter, setFilter] = useState<PlannerSuggestion["severity"] | null>(null);

  const counts = {
    risk: suggestions.filter((s) => s.severity === "risk").length,
    opportunity: suggestions.filter((s) => s.severity === "opportunity").length,
    info: suggestions.filter((s) => s.severity === "info").length,
  };
  const visible = filter ? suggestions.filter((s) => s.severity === filter) : suggestions;

  const chips = [
    { key: null as PlannerSuggestion["severity"] | null, label: "All", count: suggestions.length },
    { key: "risk" as const, label: "Risks", count: counts.risk },
    { key: "opportunity" as const, label: "Opportunities", count: counts.opportunity },
    { key: "info" as const, label: "Insights", count: counts.info },
  ];

  return (
    <TabSection
      title="AI Planner"
      icon={<Sparkles className="size-4" strokeWidth={1.75} />}
      action={
        <GoldButton onClick={() => alert("Re-run planner — wire this to your planning service.")}>
          <RefreshCw className="size-3.5" strokeWidth={2} /> Re-run analysis
        </GoldButton>
      }
    >
      <div className="px-5">
        <p className="text-[12.5px] leading-relaxed text-white/55">
          Schedule and cost signals generated from the current milestone and material data. Suggestions are advisory —
          nothing here changes the plan until you apply it.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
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

      <div className="grid grid-cols-1 gap-3 p-5 lg:grid-cols-2">
        {visible.map((s, i) => (
          <SuggestionCard key={i} suggestion={s} />
        ))}
      </div>

      <div className="mx-5 mb-5 rounded-xl border border-white/[0.06] bg-[#131211] px-4 py-3.5">
        <p className="text-[12px] text-white/50">Forecast confidence</p>
        <p className="mt-1 text-[13px] text-white/70">
          Based on {progress}% reported progress across {suggestions.length} active signals.
        </p>
      </div>
    </TabSection>
  );
}

function SuggestionCard({ suggestion }: { suggestion: PlannerSuggestion }) {
  const tone = TONE[suggestion.severity];
  const Icon = tone.icon;
  return (
    <article className="flex gap-3.5 rounded-xl border border-white/[0.07] bg-[#131211] px-4 py-3.5 transition-colors hover:border-[#C9A24D]/35 hover:bg-[#171615]">
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone.fill}`}>
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[13.5px] font-bold leading-snug text-white">{suggestion.title}</h3>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ${tone.fill} ${tone.chip}`}>
            {tone.label}
          </span>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/55">{suggestion.detail}</p>
        <p className="mt-2 text-[12px] font-semibold text-[#E5C158]">{suggestion.impact}</p>
      </div>
    </article>
  );
}

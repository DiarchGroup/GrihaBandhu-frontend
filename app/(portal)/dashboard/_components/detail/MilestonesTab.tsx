"use client";

import { CheckCircle2, FileSignature, Map as Flag } from "lucide-react";
import type { Milestone } from "./data";
import { EmptyState } from "./shared";
import { cn } from "@/lib/utils";

export default function MilestonesTab({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return (
      <EmptyState
        icon={<Flag className="size-6" />}
        message="No milestones have been created for this project yet."
        action={
          <button className="h-10 px-6 mt-2 rounded-full border border-[#C9A24D]/40 bg-[#241E12] text-[#C9A24D] text-[12px] font-bold hover:bg-[#2E2617] transition-all cursor-pointer">
            + Add Milestone
          </button>
        }
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] p-4 sm:p-5 shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
        <h2 className="font-[Canela,serif] text-[15px] font-bold text-white!">Project Milestones</h2>
        <div className="flex flex-wrap gap-2">
          {milestones.filter(m => m.status === 'completed').length > 0 && (
            <span className="px-3 py-1 bg-[#22C55E]/10 text-[#22C55E] text-[10px] font-bold uppercase tracking-widest rounded-full ring-1 ring-inset ring-[#22C55E]/30">
              {milestones.filter(m => m.status === 'completed').length} Completed
            </span>
          )}
          {milestones.filter(m => m.status === 'in-progress').length > 0 && (
             <span className="px-3 py-1 bg-[#C9A24D]/10 text-[#C9A24D] text-[10px] font-bold uppercase tracking-widest rounded-full ring-1 ring-inset ring-[#C9A24D]/30">
               {milestones.filter(m => m.status === 'in-progress').length} In Progress
             </span>
          )}
        </div>
      </div>

      <div className="relative">
        {/* Rail, dot and row indent share these offsets — change them together. */}
        <div className="absolute left-[15px] sm:left-[27px] top-4 bottom-4 w-[2px] bg-white/[0.08]" />
        <div className="space-y-5 sm:space-y-8">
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
    <div className="relative pl-9 sm:pl-16 group">
      <div className={cn("absolute left-2 sm:left-5 top-1.5 size-4 rounded-full border-2 z-10 bg-[#0D0C0B] transition-all",
        done ? "border-[#22C55E] bg-[#22C55E] shadow-[0_0_10px_rgba(34,197,94,0.5)]" :
        active ? "border-[#C9A24D] shadow-[0_0_10px_rgba(201,162,77,0.5)]" :
        "border-white/20"
      )} />

      <div className="rounded-xl border border-white/[0.06] bg-[#131211] p-4 sm:p-5 transition-all duration-300 group-hover:border-[#C9A24D]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/45 mb-1">Stage {(index + 1).toString().padStart(2, '0')} • {done ? "Finished on" : "Target"} {ms.date}</p>
          <h4 className={cn("font-[Canela,serif] text-[15px] font-bold leading-tight", !done && !active ? "text-white/40" : "text-white!")}>{ms.title}</h4>
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/55">
              <CheckCircle2 className={cn("size-3.5", done ? "text-[#22C55E]" : "text-white/25")} /> Engineer Sign-off
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/55">
              <FileSignature className={cn("size-3.5", done ? "text-[#22C55E]" : "text-white/25")} /> Inspection Report
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className={cn("inline-flex px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full ring-1 ring-inset",
            done ? "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/30" :
            active ? "bg-[#C9A24D]/10 text-[#C9A24D] ring-[#C9A24D]/30" :
            "bg-white/[0.06] text-white/50 ring-white/[0.12]"
          )}>
            {done ? "Completed" : active ? "In Progress" : "Pending"}
          </span>
        </div>
      </div>
    </div>
  );
}

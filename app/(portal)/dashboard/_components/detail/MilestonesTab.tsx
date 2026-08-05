import { CheckCircle2, FileSignature, Map as Flag, Plus } from "lucide-react";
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
        <h2 className="font-header text-[28px] tracking-tight text-[#0D0B0E]">Project Milestones</h2>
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

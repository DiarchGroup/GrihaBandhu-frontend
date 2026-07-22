import { Check, Circle } from "lucide-react";
import type { Milestone } from "./data";

export default function MilestonesTab({ milestones }: { milestones: Milestone[] }) {
  return (
    <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
        <h2 className="text-[15px] font-bold text-[#111111]">Construction Milestones</h2>
      </header>
      <ol className="px-5 py-4">
        {milestones.map((ms, i) => (
          <MilestoneRow key={i} ms={ms} last={i === milestones.length - 1} />
        ))}
      </ol>
    </section>
  );
}

function MilestoneRow({ ms, last }: { ms: Milestone; last: boolean }) {
  const done = ms.status === "completed";
  const active = ms.status === "in-progress";

  const node = done
    ? "bg-[#ECFDF5] ring-2 ring-[#A7F3D0] text-[#059669]"
    : active
    ? "bg-white ring-2 ring-[#F59E0B] text-[#F59E0B]"
    : "bg-white ring-2 ring-[#E5E7EB] text-[#C7CBD1]";

  const badge = done
    ? { text: "Completed", cls: "bg-[#ECFDF5] text-[#059669]" }
    : active
    ? { text: "In Progress", cls: "bg-[#FEF6E7] text-[#B45309]" }
    : { text: "Pending", cls: "bg-[#F3F4F6] text-[#9CA3AF]" };

  return (
    <li className="relative flex items-start gap-4 pb-8 last:pb-0">
      {!last && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-[#E9EBEF]" />}
      <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full ${node}`}>
        {done ? <Check className="size-4" strokeWidth={2.5} /> : <Circle className="size-2 fill-current" strokeWidth={0} />}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[15px] font-bold text-[#111111] leading-tight">{ms.title}</p>
        <p className="mt-1 text-[13px] text-[#9CA3AF]">{done ? "Finished" : "Target"} {ms.date}</p>
      </div>
      <span className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold ${badge.cls}`}>
        {badge.text}
      </span>
    </li>
  );
}

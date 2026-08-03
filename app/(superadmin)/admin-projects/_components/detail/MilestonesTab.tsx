import { Check, Circle, Milestone as MilestoneIcon } from "lucide-react";
import type { Milestone } from "./data";
import { TabSection } from "./shared";

export default function MilestonesTab({ milestones }: { milestones: Milestone[] }) {
  return (
    <TabSection title="Construction Milestones" icon={<MilestoneIcon className="size-4" strokeWidth={1.75} />}>
      <ol className="px-5 pb-5">
        {milestones.map((ms, i) => (
          <MilestoneRow key={i} ms={ms} last={i === milestones.length - 1} />
        ))}
      </ol>
    </TabSection>
  );
}

function MilestoneRow({ ms, last }: { ms: Milestone; last: boolean }) {
  const done = ms.status === "completed";
  const active = ms.status === "in-progress";

  const node = done
    ? "bg-[#22C55E]/12 ring-2 ring-[#22C55E]/45 text-[#22C55E]"
    : active
    ? "bg-[#C9A24D]/12 ring-2 ring-[#C9A24D]/60 text-[#C9A24D]"
    : "bg-white/[0.04] ring-2 ring-white/[0.10] text-white/30";

  const badge = done
    ? { text: "Completed", cls: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/25" }
    : active
    ? { text: "In Progress", cls: "bg-[#C9A24D]/10 text-[#C9A24D] ring-[#C9A24D]/30" }
    : { text: "Pending", cls: "bg-white/[0.05] text-white/45 ring-white/[0.10]" };

  return (
    <li className="relative flex items-start gap-4 pb-8 last:pb-0">
      {!last && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-white/[0.09]" />}
      <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full ${node}`}>
        {done ? <Check className="size-4" strokeWidth={2.5} /> : <Circle className="size-2 fill-current" strokeWidth={0} />}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[14px] font-bold leading-tight text-white">{ms.title}</p>
        <p className="mt-1 text-[12.5px] text-white/45">{done ? "Finished" : "Target"} {ms.date}</p>
      </div>
      <span className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${badge.cls}`}>
        {badge.text}
      </span>
    </li>
  );
}

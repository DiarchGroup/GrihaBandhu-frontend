import { Check, Circle } from "lucide-react";
import type { Milestone } from "./data";
import { EmptyState } from "./shared";

export default function MilestonesTab({ milestones }: { milestones: Milestone[] }) {
  return (
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="text-[15px] font-medium text-[var(--lux-deep)]">Milestones</h2>
      </header>
      {milestones.length === 0 ? <EmptyState message="No milestones have been added for this project yet." /> : (
        <ol className="px-6 py-6">
          {milestones.map((ms, i) => (
            <MilestoneRow key={i} ms={ms} last={i === milestones.length - 1} />
          ))}
        </ol>
      )}
    </section>
  );
}

function MilestoneRow({ ms, last }: { ms: Milestone; last: boolean }) {
  const done = ms.status === "completed";
  const active = ms.status === "in-progress";

  const node = done
    ? "bg-[var(--lux-ivory)] ring-2 ring-inset ring-[var(--lux-line)] text-[var(--lux-moss)]"
    : active
    ? "bg-white ring-2 ring-[var(--lux-gold)] text-[var(--lux-gold)]"
    : "bg-white ring-2 ring-[var(--lux-line)] text-[var(--lux-moss)] opacity-60";

  const badge = done
    ? { text: "Completed", cls: "bg-[var(--lux-paper)] text-[var(--lux-moss)] ring-[var(--lux-line)]" }
    : active
    ? { text: "In Progress", cls: "bg-[var(--lux-ivory)] text-[var(--lux-deep)] ring-[var(--lux-line)]" }
    : { text: "Pending", cls: "bg-white text-[var(--lux-moss)] opacity-60 ring-[var(--lux-line)]" };

  return (
    <li className="relative flex items-start gap-5 pb-8 last:pb-0">
      {!last && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-[var(--lux-line)]" />}
      <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full ${node}`}>
        {done ? <Check className="size-4" strokeWidth={2} /> : <Circle className="size-2 fill-current" strokeWidth={0} />}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[15px] font-medium text-[var(--lux-deep)] leading-tight">{ms.title}</p>
        <p className="mt-1 text-[13px] text-[var(--lux-moss)] opacity-80">{done ? "Finished" : "Target"} {ms.date}</p>
      </div>
      <span className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium ring-1 ring-inset ${badge.cls}`}>
        {badge.text}
      </span>
    </li>
  );
}

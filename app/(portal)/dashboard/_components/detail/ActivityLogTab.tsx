import type { ActivityEntry } from "./data";

export default function ActivityLogTab({ activity }: { activity: ActivityEntry[] }) {
  return (
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="text-[15px] font-medium text-[var(--lux-deep)]">Activity Log</h2>
      </header>
      <ul className="divide-y divide-[var(--lux-line)]">
        {activity.map((a, i) => (
          <li key={i} className="flex items-start gap-4 px-6 py-4">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--lux-gold)]" />
            <p className="flex-1 text-[14px] text-[var(--lux-moss)] opacity-90 leading-relaxed">{a.text}</p>
            <span className="shrink-0 pl-4 text-[13px] text-[var(--lux-moss)] opacity-60 whitespace-nowrap">{a.time}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { ActivityEntry } from "./data";

export default function ActivityLogTab({ activity }: { activity: ActivityEntry[] }) {
  return (
    <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
        <h2 className="text-[15px] font-bold text-[#111111]">Activity Log</h2>
      </header>
      <ul className="divide-y divide-[#F0F1F3]">
        {activity.map((a, i) => (
          <li key={i} className="flex items-start gap-3 px-5 py-4">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#2B5D97]" />
            <p className="flex-1 text-[14px] text-[#374151] leading-relaxed">{a.text}</p>
            <span className="shrink-0 pl-4 text-[13px] text-[#9CA3AF] whitespace-nowrap">{a.time}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

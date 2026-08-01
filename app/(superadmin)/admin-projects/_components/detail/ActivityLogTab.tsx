import { ScrollText } from "lucide-react";
import type { ActivityEntry } from "./data";
import { TabSection } from "./shared";

export default function ActivityLogTab({ activity }: { activity: ActivityEntry[] }) {
  return (
    <TabSection title="Activity Log" icon={<ScrollText className="size-4" strokeWidth={1.75} />}>
      <ul className="px-5 pb-5">
        {activity.map((a, i) => (
          <li
            key={i}
            className="flex items-start gap-3 border-t border-white/[0.05] py-3.5 first:border-t-0 first:pt-0"
          >
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#C9A24D]" />
            <p className="flex-1 text-[13px] leading-relaxed text-white/70">{a.text}</p>
            <span className="shrink-0 whitespace-nowrap pl-4 text-[12px] text-white/40">{a.time}</span>
          </li>
        ))}
      </ul>
    </TabSection>
  );
}

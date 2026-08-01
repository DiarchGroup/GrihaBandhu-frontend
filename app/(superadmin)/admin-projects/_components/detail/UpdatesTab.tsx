import { Plus, MessageSquare } from "lucide-react";
import type { Update } from "./data";
import { TabSection, GoldButton } from "./shared";

export default function UpdatesTab({ updates }: { updates: Update[] }) {
  return (
    <TabSection
      title="Site Updates"
      icon={<MessageSquare className="size-4" strokeWidth={1.75} />}
      action={
        <GoldButton onClick={() => alert("Post update — wire this to your updates API.")}>
          <Plus className="size-3.5" strokeWidth={2.5} /> Post Update
        </GoldButton>
      }
    >
      <ul className="space-y-2.5 px-5 pb-5">
        {updates.map((u, i) => (
          <li key={i} className="rounded-xl border border-white/[0.07] bg-[#131211] px-4 py-3.5">
            <p className="text-[14px] font-bold leading-tight text-white">{u.title}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/65">{u.body}</p>
            <p className="mt-2 text-[12px] text-white/40">{u.author} · {u.date}</p>
          </li>
        ))}
      </ul>
    </TabSection>
  );
}

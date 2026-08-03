import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Update } from "./data";

export default function UpdatesTab({ updates }: { updates: Update[] }) {
  return (
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="text-[15px] font-medium text-[var(--lux-deep)]">Site Updates</h2>
        <Button
          type="button"
          onClick={() => alert("Post update — wire this to your updates API.")}
          className="h-9 gap-2 rounded-[10px] bg-[var(--lux-ink)] px-4 text-[13px] font-medium text-white hover:opacity-90 cursor-pointer transition-opacity"
        >
          <Plus className="size-4" strokeWidth={1.8} /> Post Update
        </Button>
      </header>
      <ul className="divide-y divide-[var(--lux-line)]">
        {updates.map((u, i) => (
          <li key={i} className="px-6 py-5">
            <p className="text-[15px] font-medium text-[var(--lux-deep)] leading-tight">{u.title}</p>
            <p className="mt-2 text-[14px] text-[var(--lux-moss)] opacity-85 leading-relaxed">{u.body}</p>
            <p className="mt-3 text-[13px] text-[var(--lux-moss)] opacity-60">{u.author} · {u.date}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

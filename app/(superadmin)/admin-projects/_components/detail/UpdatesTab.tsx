import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Update } from "./data";

export default function UpdatesTab({ updates }: { updates: Update[] }) {
  return (
    <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="flex items-center justify-between px-5 py-3.5 border-b border-[#F0F1F3]">
        <h2 className="text-[15px] font-bold text-[#111111]">Site Updates</h2>
        <Button
          type="button"
          onClick={() => alert("Post update — wire this to your updates API.")}
          className="h-9 gap-2 rounded-md bg-[#2E6BD6] px-4 text-[13px] font-semibold text-white hover:bg-[#2559B8] cursor-pointer"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Post Update
        </Button>
      </header>
      <ul className="divide-y divide-[#F0F1F3]">
        {updates.map((u, i) => (
          <li key={i} className="px-5 py-4">
            <p className="text-[15px] font-bold text-[#111111] leading-tight">{u.title}</p>
            <p className="mt-1.5 text-[14px] text-[#4B5563] leading-relaxed">{u.body}</p>
            <p className="mt-2 text-[13px] text-[#9CA3AF]">{u.author} · {u.date}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

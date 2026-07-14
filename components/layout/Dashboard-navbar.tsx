import { Bell, ChevronDown } from "lucide-react";
import type { SessionUser } from "@/lib/server/auth";

export default function DashboardNavbar({ user }: { user: SessionUser }) {
  const initials = user?.name
    ? user.name.trim().split(/\s+/).map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "RO";

  return (
    <header className="h-[60px] bg-white border-b border-[#E5E7EB] flex items-center pl-16 pr-4 sm:px-6 gap-4 shrink-0 z-30">

      {/* Right: Actions + User */}
      <div className="flex items-center gap-2 ml-auto">
        {/* Notification Bell */}
        <button className="relative size-9 grid place-items-center rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] transition-colors cursor-pointer">
          <Bell className="size-4 text-[#6B7280]" />
          <span className="absolute top-1.5 right-1.5 size-2 bg-[#EF4444] rounded-full border border-white" />
        </button>

        {/* User Info */}
        <div className="flex items-center gap-2 border-l border-[#E5E7EB] pl-3 cursor-pointer group">
          <span className="grid size-8 place-items-center rounded-full bg-[#111111] text-[11px] font-bold text-white select-none">
            {initials}
          </span>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-bold text-[#111111] leading-tight">{user.name}</span>
            <span className="text-[9px] text-[#9CA3AF] font-semibold leading-tight">Project Owner</span>
          </div>
          <ChevronDown className="size-3.5 text-[#9CA3AF] hidden sm:block" />
        </div>
      </div>
    </header>
  );
}

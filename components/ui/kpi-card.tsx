import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  className?: string;
}

export function KPICard({ label, value, icon: Icon, trend, trendUp, className }: KPICardProps) {
  return (
    <div className={cn("bg-white border border-[#ECE6DD] p-5 sm:p-6 rounded-[24px] shadow-sm flex flex-col justify-between min-h-[140px] relative overflow-hidden group", className)}>
      <div className="flex justify-between items-start mb-4">
        <Icon className="size-5 text-[#8F8A94]" strokeWidth={1.5} />
        {trend && (
          <span className={cn("text-[10px] font-bold tracking-widest bg-zinc-50 px-2 py-0.5 rounded-md", trendUp ? "text-purple-600" : "text-[#8F8A94]")}>
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-[28px] sm:text-[32px] font-serif tracking-[-0.02em] text-[#0D0B0E] leading-none mb-1">{value}</p>
        <p className="text-[12px] text-[#8F8A94] font-medium">{label}</p>
      </div>
    </div>
  );
}

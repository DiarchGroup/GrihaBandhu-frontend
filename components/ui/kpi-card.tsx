import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  className?: string;
  /** Smaller type for long INR strings so they stay inside the card. */
  compact?: boolean;
}

export function KPICard({ label, value, icon: Icon, trend, trendUp, className, compact }: KPICardProps) {
  return (
    <div className={cn("bg-white border border-[#ECE6DD] p-3.5 sm:p-4 rounded-[24px] shadow-sm flex flex-col justify-between min-h-[120px] relative overflow-hidden group", className)}>
      <div className="flex justify-between items-start mb-2.5">
        <Icon className="size-5 text-[#8F8A94]" strokeWidth={1.5} />
        {trend && (
          <span className={cn("text-[10px] font-bold tracking-widest bg-zinc-50 px-2 py-0.5 rounded-md", trendUp ? "text-purple-600" : "text-[#8F8A94]")}>
            {trend}
          </span>
        )}
      </div>
      <div>
        <p
          title={value}
          className={cn(
            "font-serif tracking-[-0.02em] text-[#0D0B0E] leading-none mb-1 truncate",
            compact ? "text-[20px] sm:text-[22px] xl:text-[24px]" : "text-[28px] sm:text-[32px]"
          )}
        >
          {value}
        </p>
        <p className="text-[12px] text-[#8F8A94] font-medium">{label}</p>
      </div>
    </div>
  );
}

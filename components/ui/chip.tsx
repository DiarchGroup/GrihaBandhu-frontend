import { cn } from "@/lib/utils";
import React from "react";

interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "error" | "purple";
  icon?: any;
}

export function Chip({ className, variant = "default", icon: Icon, children, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest whitespace-nowrap transition-colors",
        {
          "bg-zinc-100 text-zinc-600": variant === "default",
          "bg-green-50 text-green-700 border border-green-200/50": variant === "success",
          "bg-[#FDF9F0] text-[#8C6D23] border border-[#F5E6C4]": variant === "warning",
          "bg-red-50 text-red-700 border border-red-200/50": variant === "error",
          "bg-[#FCFAF6] text-[#2B0A45] border border-[#ECE6DD]": variant === "purple",
        },
        className
      )}
      {...props}
    >
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  );
}

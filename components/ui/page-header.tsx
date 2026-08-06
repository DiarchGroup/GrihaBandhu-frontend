import { cn } from "@/lib/utils";
import React from "react";

export interface PageHeaderProps {
  badge?: React.ReactNode;
  title: React.ReactNode;
  metadata?: React.ReactNode;
  chips?: React.ReactNode;
  kpis?: React.ReactNode;
  className?: string;
}

export function PageHeader({ badge, title, metadata, chips, kpis, className }: PageHeaderProps) {
  return (
    <div className={cn("w-full max-w-[1400px] mx-auto pb-8 border-b border-[#ECE6DD] mb-8 flex flex-col lg:flex-row lg:items-start justify-between gap-8", className)}>
      {/* Left Column: Title & Info */}
      <div className="flex flex-col gap-6 max-w-3xl">
        {badge && (
          <div className="flex items-center gap-2">
            {badge}
          </div>
        )}
        <h1 className="text-[48px] sm:text-[56px] font-bold leading-[1.1] tracking-[-0.04em] text-[#0D0B0E]">
          {title}
        </h1>
        {metadata && (
          <div className="flex flex-wrap items-center gap-x-12 gap-y-6 mt-2">
            {metadata}
          </div>
        )}
        {chips && (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {chips}
          </div>
        )}
      </div>

      {/* Right Column: KPIs */}
      {kpis && (
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap gap-4 shrink-0 mt-4 lg:mt-0 w-full lg:w-auto">
          {kpis}
        </div>
      )}
    </div>
  );
}

export function PageHeaderMeta({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: any }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[12px] font-semibold uppercase tracking-widest text-[#8F8A94]">{label}</p>
      <div className="flex items-center gap-1.5 text-[14px] font-medium text-[#0D0B0E]">
        {Icon && <Icon className="size-3.5 text-[#D4A34A] shrink-0" />}
        <span className="truncate max-w-[200px] sm:max-w-none">{value}</span>
      </div>
    </div>
  );
}

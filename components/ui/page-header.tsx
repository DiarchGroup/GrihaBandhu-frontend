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
      <div className="flex flex-col gap-6 max-w-3xl min-w-0">
        {badge && (
          <div className="flex items-center gap-2">
            {badge}
          </div>
        )}
        {/* break-words so an unspaced name (Villa_Patna_BaileyRoad) wraps
            instead of forcing the header wider than its column. */}
        <h1 className="text-[48px] sm:text-[56px] font-bold leading-[1.1] tracking-[-0.04em] text-[#0D0B0E] break-words min-w-0">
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

      {/* Right Column: KPIs. auto-rows-fr + equal columns keep every tile the
          same height and width regardless of label length — flex sized them to
          content, so a longer label made its card wider than its neighbours. */}
      {kpis && (
        <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-4 shrink-0 mt-4 lg:mt-0 w-full lg:w-auto lg:min-w-[560px] lg:pr-2 xl:pr-4">
          {kpis}
        </div>
      )}
    </div>
  );
}

export function PageHeaderMeta({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: any }) {
  const title = typeof value === "string" ? value : undefined;
  return (
    // min-w-0 lets the cell shrink inside the flex row; without it a long value
    // (a full site address) can't be truncated and pushes the KPI grid off-screen.
    <div className="flex flex-col gap-1.5 min-w-0">
      <p className="text-[12px] font-semibold uppercase tracking-widest text-[#8F8A94]">{label}</p>
      <div className="flex items-center gap-1.5 text-[14px] font-medium text-[#0D0B0E] min-w-0">
        {Icon && <Icon className="size-3.5 text-[#D4A34A] shrink-0" />}
        {/* Capped rather than sm:max-w-none: the full value stays available as a
            tooltip instead of expanding the header. */}
        <span className="truncate max-w-[200px] sm:max-w-[280px] lg:max-w-[320px]" title={title}>
          {value}
        </span>
      </div>
    </div>
  );
}

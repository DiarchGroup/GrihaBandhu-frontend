import { cn } from "@/lib/utils";
import React from "react";

export interface PageHeaderProps {
  badge?: React.ReactNode;
  title: React.ReactNode;
  metadata?: React.ReactNode;
  chips?: React.ReactNode;
  kpis?: React.ReactNode;
  className?: string;
  /** Dark/gold skin, matching the admin project detail view. */
  dark?: boolean;
}

export function PageHeader({ badge, title, metadata, chips, kpis, className, dark }: PageHeaderProps) {
  // The dark variant stacks title over a full-width KPI row; the light one
  // keeps the original two-column split.
  return (
    <div
      className={cn(
        "w-full max-w-[1400px] mx-auto pb-8 mb-8 flex flex-col justify-between border-b",
        dark ? "gap-6 border-[#C9A24D]/25" : "gap-8 lg:flex-row lg:items-start border-[#ECE6DD]",
        className
      )}
    >
      {/* Left Column: Title & Info */}
      <div className={cn("flex flex-col min-w-0", dark ? "gap-2.5" : "gap-6 max-w-3xl")}>
        {badge && (
          <div className="flex items-center gap-2">
            {badge}
          </div>
        )}
        {/* break-words so an unspaced name (Villa_Patna_BaileyRoad) wraps
            instead of forcing the header wider than its column. */}
        <h1
          className={cn(
            "font-bold tracking-[-0.03em] break-words min-w-0",
            dark
              // -mt-1 trims the serif face's built-in ascent gap so the name sits
              // closer to the hero's top edge.
              ? "font-[Canela,serif] leading-[1.05] -mt-1 text-[24px] sm:text-[34px] lg:text-[42px]"
              : "leading-[1.1] text-[32px] sm:text-[48px] lg:text-[56px] text-[#0D0B0E]"
          )}
          // Inline, not a utility class: `.dashboard-portal h1` sets a dark ink
          // colour and outranks a single Tailwind class.
          style={dark ? { color: "#E5C158" } : undefined}
        >
          {title}
        </h1>
        {metadata && (
          <div className={cn("flex flex-wrap items-start", dark ? "gap-x-6 sm:gap-x-10 gap-y-4" : "gap-x-6 sm:gap-x-12 gap-y-6 mt-2")}>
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
          same height and width regardless of label length - flex sized them to
          content, so a longer label made its card wider than its neighbours. */}
      {kpis && (
        <div
          className={cn(
            "grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-3 sm:gap-4 w-full",
            dark ? "" : "shrink-0 mt-4 lg:mt-0 lg:w-auto lg:min-w-[560px] lg:pr-2 xl:pr-4"
          )}
        >
          {kpis}
        </div>
      )}
    </div>
  );
}

export function PageHeaderMeta({ label, value, icon: Icon, dark, labelIcon }: {
  label: string; value: React.ReactNode; icon?: any; dark?: boolean;
  /** Renders `icon` beside the label instead of the value. */
  labelIcon?: boolean;
}) {
  if (value === null || value === undefined || value === "") return null;
  const title = typeof value === "string" ? value : undefined;
  return (
    // min-w-0 lets the cell shrink inside the flex row; without it a long value
    // (a full site address) can't be truncated and pushes the KPI grid off-screen.
    <div className="flex flex-col gap-1.5 min-w-0">
      <p
        className={cn(
          "flex items-center gap-1.5 text-[12px]",
          dark
            ? "font-[Canela,serif] font-bold text-white/70"
            : "font-semibold uppercase tracking-widest text-[#8F8A94]"
        )}
      >
        {Icon && labelIcon && <Icon className="size-3.5 text-[#D4A34A] shrink-0" />}
        {label}
      </p>
      <div
        className={cn(
          "flex items-center gap-1.5 text-[14px] font-medium min-w-0",
          Icon && labelIcon && "pl-5",
          dark ? "text-white" : "text-[#0D0B0E]"
        )}
      >
        {Icon && !labelIcon && <Icon className="size-3.5 text-[#D4A34A] shrink-0" />}
        {/* Capped rather than sm:max-w-none: the full value stays available as a
            tooltip instead of expanding the header. */}
        <span className="truncate max-w-[200px] sm:max-w-[280px] lg:max-w-[320px]" title={title}>
          {value}
        </span>
      </div>
    </div>
  );
}

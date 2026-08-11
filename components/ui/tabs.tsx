import { cn } from "@/lib/utils";
import React from "react";
import { LucideIcon } from "lucide-react";

export interface TabItem {
  id: string;
  label: string;
  icon?: any;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
  /** Optional content pinned to the right end of the tab row. */
  trailing?: React.ReactNode;
  /** Dark/gold capsule skin, matching the admin project detail view. */
  dark?: boolean;
}

export function Tabs({ tabs, activeTab, onChange, className, trailing, dark }: TabsProps) {
  return (
    <div
      className={cn(
        dark
          // Hugs its content instead of spanning the row, with a warm halo
          // bleeding onto the page behind it.
          ? "inline-flex max-w-full rounded-full border border-[#C9A24D]/45 bg-[#0F0E0D] p-2 shadow-[0_0_34px_-4px_rgba(201,162,77,0.38)]"
          : "w-full border-b border-[#ECE6DD]",
        className
      )}
    >
      <nav
        className={cn(
          "flex items-center overflow-x-auto scrollbar-none",
          dark ? "gap-1" : "gap-3 pb-4 px-2"
        )}
        aria-label="Tabs"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                "flex items-center gap-2 transition-all select-none cursor-pointer whitespace-nowrap",
                dark
                  ? cn(
                      "shrink-0 rounded-full px-5 py-2.5 text-[13px] font-semibold",
                      active
                        ? "bg-[#151310] text-white ring-1 ring-inset ring-[#C9A24D] shadow-[0_0_16px_-4px_rgba(201,162,77,0.55)]"
                        : "text-white/75 hover:bg-white/[0.05] hover:text-white"
                    )
                  : cn(
                      "px-5 py-2.5 rounded-[16px] border text-[14px] font-medium",
                      active
                        ? "bg-[#2B0A45] border-[#2B0A45] text-white shadow-[0_4px_12px_rgba(43,10,69,0.2)]"
                        : "bg-white border-[#ECE6DD] text-[#8F8A94] hover:bg-[#F4F2F7] hover:text-[#2B0A45] hover:border-[#2B0A45]/30"
                    )
              )}
            >
              {tab.icon && (
                <tab.icon
                  className={cn(
                    dark
                      ? cn("size-4 shrink-0", active ? "text-[#C9A24D]" : "text-white/60")
                      : cn("size-4", active ? "text-white" : "text-[#8F8A94] group-hover:text-[#2B0A45]")
                  )}
                  strokeWidth={active ? 2 : 1.75}
                />
              )}
              <span className={cn(!dark && (active ? "font-bold text-white" : "font-medium"))}>
                {tab.label}
              </span>
            </button>
          );
        })}
        {trailing && <div className="ml-auto shrink-0 pl-3">{trailing}</div>}
      </nav>
    </div>
  );
}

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
}

export function Tabs({ tabs, activeTab, onChange, className, trailing }: TabsProps) {
  return (
    <div className={cn("w-full border-b border-[#ECE6DD]", className)}>
      <nav className="flex items-center gap-3 overflow-x-auto scrollbar-none pb-4 px-2" aria-label="Tabs">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-[16px] border text-[14px] font-medium transition-all select-none cursor-pointer whitespace-nowrap",
                active
                  ? "bg-[#2B0A45] border-[#2B0A45] text-white shadow-[0_4px_12px_rgba(43,10,69,0.2)]"
                  : "bg-white border-[#ECE6DD] text-[#8F8A94] hover:bg-[#F4F2F7] hover:text-[#2B0A45] hover:border-[#2B0A45]/30"
              )}
            >
              {tab.icon && (
                <tab.icon
                  className={cn("size-4", active ? "text-white" : "text-[#8F8A94] group-hover:text-[#2B0A45]")}
                  strokeWidth={active ? 2 : 1.75}
                />
              )}
              <span className={cn(active ? "font-bold text-white" : "font-medium")}>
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

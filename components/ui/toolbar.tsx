import React from "react";
import { Search, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// ── 1. CONTAINER ─────────────────────────────────────────────────────────────
export function ToolbarContainer({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 w-full", className)} {...props}>
      {children}
    </div>
  );
}

export function ToolbarActions({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-nowrap items-center gap-4 w-full lg:w-auto overflow-x-auto no-scrollbar", className)} {...props}>
      {children}
    </div>
  );
}

// ── 2. SEARCH BAR ────────────────────────────────────────────────────────────
interface ToolbarSearchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string;
  shortcut?: string;
}

export function ToolbarSearch({ className, containerClassName, shortcut, ...props }: ToolbarSearchProps) {
  return (
    <div className={cn("relative w-full lg:max-w-md", containerClassName)}>
      <Search className="absolute left-6 top-1/2 -translate-y-1/2 size-5 text-[#2B0A45]" />
      <input
        type="text"
        className={cn(
          "w-full h-14 bg-white border border-[#ECE6DD] rounded-[16px] pl-14 pr-4 text-[16px] font-medium text-[#0D0B0E] placeholder:text-[#8F8A94] focus:outline-none focus:ring-4 focus:ring-[#2B0A45]/10 focus:border-[#2B0A45]/30 hover:border-[#D0C9D6] transition-all shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)]",
          shortcut ? "pr-14" : "",
          className
        )}
        {...props}
      />
      {shortcut && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-white border border-[#ECE6DD] px-2 py-1 rounded-md text-[12px] font-medium text-[#8F8A94] pointer-events-none">
          {shortcut}
        </div>
      )}
    </div>
  );
}

// ── 3. STANDARD BUTTON ───────────────────────────────────────────────────────
export interface ToolbarButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ElementType;
}

export function ToolbarButton({ className, icon: Icon, children, ...props }: ToolbarButtonProps) {
  return (
    <button
      className={cn(
        "group h-14 px-6 rounded-[16px] bg-white border border-[#ECE6DD] text-[16px] font-medium text-[#0D0B0E] transition-all flex items-center gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] whitespace-nowrap shrink-0",
        "hover:bg-[#F4F2F7] hover:border-[#2B0A45]/30 hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-[2px]",
        "active:bg-[#2B0A45] active:text-white active:border-[#2B0A45] active:shadow-[0_0_15px_rgba(43,10,69,0.2)] active:translate-y-0",
        className
      )}
      {...props}
    >
      {Icon && <Icon className="size-4.5 text-[#2B0A45] group-active:text-white -ml-1 transition-colors" strokeWidth={2} />}
      {children}
    </button>
  );
}

// ── 4. DROPDOWN BUTTON ───────────────────────────────────────────────────────
export function DropdownButton({ className, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "group h-14 px-6 rounded-[16px] bg-white border border-[#ECE6DD] text-[16px] font-medium text-[#0D0B0E] transition-all flex items-center gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)] whitespace-nowrap shrink-0",
        "hover:bg-[#F4F2F7] hover:border-[#2B0A45]/30 hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-[2px]",
        "active:bg-[#2B0A45] active:text-white active:border-[#2B0A45] active:shadow-[0_0_15px_rgba(43,10,69,0.2)] active:translate-y-0",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown className="size-4 text-[#2B0A45] group-active:text-white ml-1 transition-colors" />
    </button>
  );
}

// ── 5. PRIMARY CTA BUTTON ────────────────────────────────────────────────────
export function PrimaryCTAButton({ className, icon: Icon, children, ...props }: ToolbarButtonProps) {
  return (
    <button
      className={cn(
        "group h-14 px-7 rounded-[16px] bg-[#2B0A45] hover:bg-[#1E0632] text-white text-[16px] font-medium transition-all flex items-center gap-2 shadow-[0_8px_20px_rgba(43,10,69,0.2)] hover:shadow-[0_12px_24px_rgba(43,10,69,0.3)] hover:-translate-y-[2px] active:translate-y-0 active:shadow-[0_4px_12px_rgba(43,10,69,0.4)] whitespace-nowrap shrink-0",
        className
      )}
      {...props}
    >
      {Icon && <Icon className="size-4.5 text-white -ml-1" strokeWidth={2} />}
      {children}
    </button>
  );
}

// ── 6. ICON BUTTON ───────────────────────────────────────────────────────────
export function IconButton({ className, icon: Icon, ...props }: ToolbarButtonProps) {
  return (
    <button
      className={cn(
        "group size-14 rounded-[16px] bg-white border border-[#ECE6DD] text-[#0D0B0E] transition-all flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.02)] shrink-0",
        "hover:bg-[#F4F2F7] hover:border-[#2B0A45]/30 hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-[2px]",
        "active:bg-[#2B0A45] active:text-white active:border-[#2B0A45] active:shadow-[0_0_15px_rgba(43,10,69,0.2)] active:translate-y-0",
        className
      )}
      {...props}
    >
      {Icon && <Icon className="size-5 text-[#2B0A45] group-active:text-white transition-colors" strokeWidth={2} />}
    </button>
  );
}

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

// The established dark/gold project-tab shell, shared with standalone workflows.
export function TabSection({
  title,
  icon,
  action,
  children,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"section">, "title"> & {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section
      {...props}
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)]",
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
        <h2 className="inline-flex min-w-0 items-center gap-2.5 font-[Canela,serif] text-[14px] font-bold text-white! sm:text-[15px]">
          {icon && <span className="shrink-0 text-[#C9A24D]">{icon}</span>}
          <span className="break-words">{title}</span>
        </h2>
        {action && <div className="min-w-0 max-w-full shrink-0">{action}</div>}
      </header>
      {children}
    </section>
  );
}

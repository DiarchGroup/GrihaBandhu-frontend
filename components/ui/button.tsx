import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
  /** Established dark/gold portal skin; leaves existing default surfaces intact. */
  dark?: boolean;
  /** Render the child element (e.g. a Link) instead of a <button>, merging button styles onto it. */
  asChild?: boolean;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", dark = false, asChild = false, ...props },
    ref,
  ) => {
    const classes = cn(
      "inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
      variant === "primary" &&
        "bg-primary text-primary-foreground hover:bg-primary/90",
      variant === "secondary" &&
        "border border-border bg-surface text-foreground hover:bg-muted",
      variant === "ghost" &&
        "text-muted-foreground hover:bg-muted hover:text-foreground",
      variant === "destructive" &&
        "border border-red-400/30 text-red-300 hover:bg-red-400/10",
      className,
      dark &&
        "h-auto min-h-10 max-w-full rounded-full px-4 py-2 text-center text-[13px] font-semibold leading-snug no-underline focus-visible:ring-[#C9A24D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0C0B] disabled:cursor-not-allowed",
      dark &&
        variant === "primary" &&
        "border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] text-[#080808] shadow-[0_4px_16px_rgba(200,149,60,0.20)] hover:brightness-110",
      dark &&
        variant === "secondary" &&
        "border border-white/[0.12] bg-[#17161A] text-white hover:border-[#C9A24D]/45 hover:bg-[#1D1B19]",
      dark && variant === "ghost" && "text-[#E5C158] hover:bg-[#C9A24D]/10",
    );

    if (asChild && React.isValidElement(props.children)) {
      const child = props.children as React.ReactElement<{
        className?: string;
      }>;
      return React.cloneElement(child, {
        className: cn(classes, child.props.className),
      });
    }

    return <button ref={ref} className={classes} {...props} />;
  },
);
Button.displayName = "Button";

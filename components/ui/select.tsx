"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  listClassName?: string;
  optionClassName?: string;
  /** Dark/gold skin, matching the portal's dark pages. */
  dark?: boolean;
  "aria-label"?: string;
  disabled?: boolean;
};

export function Select({
  options,
  value,
  onChange,
  placeholder = "Select an option",
  className,
  buttonClassName,
  listClassName,
  optionClassName,
  dark,
  "aria-label": ariaLabel,
  disabled = false,
}: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value);
  const selectedIndex = options.findIndex((o) => o.value === value);

  // Close on outside click.
  React.useEffect(() => {
    if (!open) return;
    const handlePointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, [open]);

  // When opening, highlight the currently selected option.
  React.useEffect(() => {
    if (open) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex]);

  // Keep the active option scrolled into view.
  React.useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const commit = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          setActiveIndex((i) => Math.min(i + 1, options.length - 1));
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          setActiveIndex((i) => Math.max(i - 1, 0));
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) commit(activeIndex);
        else setOpen(true);
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={disabled ? undefined : handleKeyDown}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-lg border pl-3 pr-3 text-left text-sm outline-none transition-colors",
          dark
            ? "border-white/[0.09] bg-[#161514] text-white hover:border-white/20 focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/15"
            : "border-[#e2e8f0] bg-white text-gray-900 focus:border-[#1d9e75] focus:ring-4 focus:ring-[#1d9e75]/10",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          buttonClassName,
        )}
      >
        <span className={cn("truncate", !selected && (dark ? "text-white/30" : "text-gray-400"))}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform duration-200",
            dark ? "text-[#C9A24D]" : "text-gray-500",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            // top-full anchors the panel to the trigger's bottom edge. Without
            // it the panel is placed after the last static sibling, which put it
            // over the button instead of below it. Horizontal anchoring is left
            // to the caller (some pass right-0), so no left-0 here — twMerge
            // does not treat left/right as conflicting and would keep both.
            "absolute top-full z-50 mt-2 max-h-60 w-full overflow-auto rounded-2xl border py-1.5 focus:outline-none",
            dark
              ? "border-[#C9923B]/40 bg-[#17161A] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.85)]"
              : "border-[#e2e8f0] bg-white shadow-lg shadow-black/5",
            listClassName,
          )}
        >
          {options.map((opt, index) => {
            const isSelected = opt.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => commit(index)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-sm transition-colors",
                  dark
                    ? isActive
                      ? "bg-[#241E12] text-[#C9A24D]"
                      : "text-white/80"
                    : isActive
                      ? "bg-[#e1f5ee] text-[#0f6e56]"
                      : "text-gray-900",
                  optionClassName,
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className={cn("size-4 shrink-0", dark ? "text-[#C9A24D]" : "text-[#1d9e75]")} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

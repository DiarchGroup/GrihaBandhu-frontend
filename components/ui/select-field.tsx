"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = { value: string; label: string };

// Nearest ancestor that scrolls — the element whose bounds crop an absolutely
// positioned child.
function scrollParent(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}

// Custom listbox styled to match the admin form inputs. Replaces a native
// <select>, whose option list can't be themed — the dark panel would otherwise
// drop into an OS-white popup mid-form.
export default function SelectField({
  value, options, placeholder = "Select…", disabled, ariaLabel, onChange,
}: {
  value: string;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  // The list is absolutely positioned inside the form's overflow-y-auto column,
  // which clips it. Flipping above the control when there isn't room below
  // keeps a field near the bottom of the panel usable.
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Open with the current value highlighted, so arrow keys move from there.
  useEffect(() => {
    if (!open) return;
    setActiveIndex(Math.max(0, options.findIndex((o) => o.value === value)));
  }, [open, value, options]);

  // Measured against the nearest scrollable ancestor, since that — not the
  // viewport — is what actually crops the list.
  const decideDirection = () => {
    const el = rootRef.current;
    if (!el) return;
    const needed = Math.min(228, options.length * 36 + 8);
    const rect = el.getBoundingClientRect();
    const clip = scrollParent(el)?.getBoundingClientRect();
    const bottom = clip ? Math.min(clip.bottom, window.innerHeight) : window.innerHeight;
    const top = clip ? Math.max(clip.top, 0) : 0;
    const below = bottom - rect.bottom;
    const above = rect.top - top;
    // Only flip if above genuinely has more room — otherwise prefer downward.
    setDropUp(below < needed && above > below);
  };

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  const commit = (index: number) => {
    const opt = options[index];
    if (opt) onChange(opt.value);
    setOpen(false);
  };

  const toggle = () => {
    if (disabled) return;
    if (!open) decideDirection();
    setOpen((o) => !o);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) { decideDirection(); setOpen(true); }
        else setActiveIndex((i) => Math.min(i + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) { decideDirection(); setOpen(true); }
        else setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Home":
        if (open) { e.preventDefault(); setActiveIndex(0); }
        break;
      case "End":
        if (open) { e.preventDefault(); setActiveIndex(options.length - 1); }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) commit(activeIndex);
        else { decideDirection(); setOpen(true); }
        break;
      case "Escape":
        if (open) { e.preventDefault(); setOpen(false); }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className={`flex h-10 w-full items-center gap-2 rounded-xl border bg-[#131211] pl-3.5 pr-3 text-left text-[13px] outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
          open
            ? "border-[#C9A24D]/50 ring-2 ring-[#C9A24D]/12"
            : "border-white/[0.07] hover:border-white/[0.14]"
        }`}
      >
        <span className={`min-w-0 flex-1 truncate ${selected ? "text-[#F3EEE6]" : "text-[#5F5A55]"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-white/50 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          // Caps at ~6 rows and scrolls; z-index clears the modal's own layers.
          className={`no-scrollbar absolute left-0 right-0 z-[120] max-h-[228px] overflow-y-auto rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)] ${
            dropUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          {options.map((opt, i) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value === value}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => commit(i)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors ${
                opt.value === value ? "font-semibold text-[#C9A24D]" : "text-white/80"
              } ${i === activeIndex ? "bg-white/[0.07]" : ""}`}
            >
              <span className="truncate">{opt.label}</span>
              {opt.value === value && (
                <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

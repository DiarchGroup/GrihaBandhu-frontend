"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { SelectOption } from "./select-field";

// Nearest ancestor that scrolls — the element whose bounds crop an absolutely
// positioned child. Same helper as SelectField.
function scrollParent(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}

// A typable SelectField: the suggestion list filters as you type, and any typed
// value is accepted — the list only suggests. Replaces a native <input list=…>,
// whose datalist popup is drawn by the OS and can't be themed to match the dark
// admin forms.
export default function ComboField({
  value, options, placeholder = "Select…", disabled, ariaLabel,
  maxLength, onChange,
}: {
  value: string;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  maxLength?: number;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const q = value.trim().toLowerCase();
  // Filter on both the raw slug and the display label, so typing either finds it.
  const matches = useMemo(() => {
    if (!q) return options;
    return options.filter(
      (o) =>
        o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q),
    );
  }, [options, q]);

  const rowCount = matches.length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Keep the highlight inside the list as it shrinks while typing.
  useEffect(() => {
    setActiveIndex((i) => (i >= rowCount ? Math.max(0, rowCount - 1) : i));
  }, [rowCount]);

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  // Measured against the nearest scrollable ancestor, since that — not the
  // viewport — is what actually crops the list.
  const decideDirection = () => {
    const el = rootRef.current;
    if (!el) return;
    const needed = Math.min(228, rowCount * 36 + 8);
    const rect = el.getBoundingClientRect();
    const clip = scrollParent(el)?.getBoundingClientRect();
    const bottom = clip ? Math.min(clip.bottom, window.innerHeight) : window.innerHeight;
    const top = clip ? Math.max(clip.top, 0) : 0;
    const below = bottom - rect.bottom;
    const above = rect.top - top;
    setDropUp(below < needed && above > below);
  };

  const commit = (index: number) => {
    if (index < matches.length) onChange(matches[index].value);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) { decideDirection(); setOpen(true); }
        else setActiveIndex((i) => Math.min(i + 1, rowCount - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) { decideDirection(); setOpen(true); }
        else setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        // Only swallow Enter while choosing — otherwise it submits the form.
        if (open && rowCount > 0) { e.preventDefault(); commit(activeIndex); }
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
      <div
        className={`flex h-10 w-full items-center gap-2 rounded-xl border bg-[#131211] pl-3.5 pr-2 transition-colors ${
          disabled ? "opacity-60" : ""
        } ${
          open
            ? "border-[#C9A24D]/50 ring-2 ring-[#C9A24D]/12"
            : "border-white/[0.07] hover:border-white/[0.14]"
        }`}
      >
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          disabled={disabled}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) { decideDirection(); setOpen(true); }
          }}
          onFocus={() => { decideDirection(); setOpen(true); }}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-[#F3EEE6] outline-none placeholder:text-[#5F5A55]"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "Close list" : "Open list"}
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            if (!open) decideDirection();
            setOpen((o) => !o);
            inputRef.current?.focus();
          }}
          className="grid size-6 shrink-0 place-items-center rounded-md text-white/50 transition-colors hover:text-white cursor-pointer"
        >
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && rowCount > 0 && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`no-scrollbar absolute left-0 right-0 z-[120] max-h-[228px] overflow-y-auto rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)] ${
            dropUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          {matches.map((opt, i) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value.toLowerCase() === q}
              onMouseEnter={() => setActiveIndex(i)}
              // mousedown, not click: the input's blur would close the list first.
              onMouseDown={(e) => { e.preventDefault(); commit(i); }}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors ${
                opt.value.toLowerCase() === q ? "font-semibold text-[#C9A24D]" : "text-white/80"
              } ${i === activeIndex ? "bg-white/[0.07]" : ""}`}
            >
              <span className="truncate">{opt.label}</span>
              {opt.value.toLowerCase() === q && (
                <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />
              )}
            </li>
          ))}

        </ul>
      )}
    </div>
  );
}

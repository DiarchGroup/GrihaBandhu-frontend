"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

// The gold filter pill used by the project list views. A custom listbox rather
// than a native <select> so the panel can carry the section's styling; keyboard
// behaviour is reimplemented here because of that.
function useDropdown(items: string[], value: string, commit: (v: string) => void) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Highlight the current selection each time the panel opens.
  useEffect(() => {
    if (open) setActiveIndex(Math.max(0, items.indexOf(value)));
  }, [open, value, items]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.min(i + 1, items.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open && items[activeIndex] !== undefined) { commit(items[activeIndex]); setOpen(false); }
        else setOpen(true);
        break;
      case "Escape":
        if (open) { e.preventDefault(); setOpen(false); }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return { open, setOpen, activeIndex, setActiveIndex, rootRef, panelRef, onKeyDown };
}

function DropdownOption({
  label, selected, highlighted, muted = false, onClick, onMouseEnter,
}: {
  label: string; selected: boolean; highlighted: boolean; muted?: boolean;
  onClick: () => void; onMouseEnter: () => void;
}) {
  return (
    <li
      role="option"
      aria-selected={selected}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-colors ${
        selected ? "text-[#C9A24D]" : muted ? "text-white/45" : "text-white/80"
      } ${highlighted ? "bg-white/[0.07]" : ""}`}
    >
      <span className="truncate">{label}</span>
      {selected && <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />}
    </li>
  );
}

// "" is the cleared state and renders as `placeholder`.
export function FilterSelect({
  icon, value, onChange, placeholder, options,
}: {
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: readonly string[];
}) {
  const active = value !== "";
  const items = useMemo(() => ["", ...options], [options]);
  const { open, setOpen, rootRef, activeIndex, setActiveIndex, onKeyDown, panelRef } =
    useDropdown(items, value, (v) => onChange(v));

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={placeholder}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        className={`flex h-11 items-center gap-2.5 rounded-full border bg-[#161514] pl-4 pr-3.5 transition-colors cursor-pointer ${
          active ? "border-[#C9A24D]/45" : "border-white/[0.09] hover:border-white/20"
        }`}
      >
        <span className={active ? "text-[#C9A24D]" : "text-white/70"}>{icon}</span>
        <span className={`text-[12.5px] font-semibold whitespace-nowrap ${active ? "text-white" : "text-white/70"}`}>
          {active ? value : placeholder}
        </span>
        <ChevronDown className={`size-3.5 shrink-0 text-white/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={panelRef}
          role="listbox"
          aria-label={placeholder}
          className="absolute left-0 top-[calc(100%+6px)] z-[80] w-full min-w-[110px] overflow-hidden rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)]"
        >
          {items.map((opt, i) => (
            <DropdownOption
              key={opt || "__all"}
              label={opt || placeholder}
              muted={opt === ""}
              selected={opt === value}
              highlighted={i === activeIndex}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => { onChange(opt); setOpen(false); }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

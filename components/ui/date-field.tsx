"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

// Custom date picker styled to match the admin form inputs. Replaces
// <input type="date">, whose calendar popup can't be themed — it drops into an
// OS-native panel mid-form, and its dd-mm-yyyy placeholder ignores our locale.
//
// Values are exchanged as "YYYY-MM-DD", same as the native input, so callers
// swapping one for the other don't change how they read or write state.

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Local-time parts, deliberately: a date input carries a calendar day, not an
// instant, so going through UTC would shift it a day either side of midnight.
function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function fromKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

// "2026-08-13" -> "13 Aug 2026", matching how dates read elsewhere in the admin.
function displayLabel(key: string): string {
  const d = fromKey(key);
  if (!d) return "";
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

// The 6x7 grid covering `month`, padded with the adjacent months' days so every
// week is full. Six rows always, so the panel doesn't resize between months.
function buildGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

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

export default function DateField({
  value, onChange, min, max, placeholder = "Select a date", disabled, ariaLabel,
  size = "md", clearable = true, placement = "auto",
}: {
  /** "YYYY-MM-DD", or "" when unset. */
  value: string;
  onChange: (value: string) => void;
  /** "YYYY-MM-DD" bounds; days outside are shown but not selectable. */
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  /** md matches the h-10/rounded-xl inputs, lg the h-11/rounded-lg ones. */
  size?: "md" | "lg";
  clearable?: boolean;
  /** "auto" flips up when the panel wouldn't fit below; "down"/"up" pin it. */
  placement?: "auto" | "down" | "up";
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  // The month on screen, which moves independently of the selection.
  const [month, setMonth] = useState(() => fromKey(value) ?? new Date());
  const rootRef = useRef<HTMLDivElement>(null);

  const todayKey = useMemo(() => toKey(new Date()), []);
  const grid = useMemo(() => buildGrid(month), [month]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Reopen on the selected date's month rather than wherever the user last
  // browsed to.
  useEffect(() => {
    if (open) setMonth(fromKey(value) ?? new Date());
  }, [open, value]);

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  // Measured against the nearest scrollable ancestor, since that — not the
  // viewport — is what actually crops the panel.
  const decideDirection = () => {
    if (placement !== "auto") {
      setDropUp(placement === "up");
      return;
    }
    const el = rootRef.current;
    if (!el) return;
    // Roughly the panel's height — header, 6 week rows, footer, padding.
    const needed = 215;
    const rect = el.getBoundingClientRect();
    const clip = scrollParent(el)?.getBoundingClientRect();
    const bottom = clip ? Math.min(clip.bottom, window.innerHeight) : window.innerHeight;
    const top = clip ? Math.max(clip.top, 0) : 0;
    const below = bottom - rect.bottom;
    const above = rect.top - top;
    setDropUp(below < needed && above > below);
  };

  const toggle = () => {
    if (disabled) return;
    if (!open) decideDirection();
    setOpen((o) => !o);
  };

  // A pinned panel can open past the container's edge, so scroll it into view.
  useEffect(() => {
    if (!open || placement === "auto") return;
    const el = rootRef.current;
    if (!el) return;
    const parent = scrollParent(el);
    if (!parent) return;
    const rect = el.getBoundingClientRect();
    const clip = parent.getBoundingClientRect();
    // Roughly the panel's height, as in decideDirection.
    const needed = 215;
    const overflow =
      placement === "down"
        ? rect.bottom + needed - clip.bottom
        : clip.top - (rect.top - needed);
    if (overflow > 0) {
      parent.scrollBy({ top: placement === "down" ? overflow + 8 : -(overflow + 8), behavior: "smooth" });
    }
  }, [open, placement]);

  const outOfRange = (key: string) =>
    (min !== undefined && min !== "" && key < min) ||
    (max !== undefined && max !== "" && key > max);

  const commit = (key: string) => {
    if (outOfRange(key)) return;
    onChange(key);
    setOpen(false);
  };

  const shiftMonth = (delta: number) =>
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); return; }
    if (e.key === "Tab") { setOpen(false); return; }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
  };

  const height = size === "lg" ? "h-11" : "h-10";
  const radius = size === "lg" ? "rounded-lg" : "rounded-xl";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={onKeyDown}
        // cursor-pointer is applied conditionally rather than alongside
        // disabled:cursor-not-allowed — later utilities win, so a flat
        // cursor-pointer would override the disabled cursor.
        className={`flex w-full items-center gap-2 border bg-[#131211] pl-3.5 pr-3 text-left text-[13px] outline-none transition-colors ${height} ${radius} ${
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
        } ${
          open
            ? "border-[#C9A24D]/50 ring-2 ring-[#C9A24D]/12"
            : `border-white/[0.07] ${disabled ? "" : "hover:border-white/[0.14]"}`
        }`}
      >
        <span className={`min-w-0 flex-1 truncate ${value ? "text-[#F3EEE6]" : "text-[#5F5A55]"}`}>
          {value ? displayLabel(value) : placeholder}
        </span>
        <CalendarDays className="size-4 shrink-0 text-white/50" strokeWidth={1.75} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={ariaLabel ?? "Choose a date"}
          // z-index clears the modal's own layers, matching SelectField.
          className={`absolute left-0 z-[120] w-[188px] rounded-xl border border-white/[0.09] bg-[#1A1918] p-2 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)] ${
            dropUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          <div className="flex items-center justify-between gap-1 pb-1.5">
            <p className="truncate text-[11px] font-semibold text-[#F3EEE6]">
              {MONTHS[month.getMonth()]} {month.getFullYear()}
            </p>
            <div className="flex shrink-0 items-center gap-0.5">
              <NavButton label="Previous month" onClick={() => shiftMonth(-1)}>
                <ChevronLeft className="size-3.5" />
              </NavButton>
              <NavButton label="Next month" onClick={() => shiftMonth(1)}>
                <ChevronRight className="size-3.5" />
              </NavButton>
            </div>
          </div>

          <div className="grid grid-cols-7">
            {WEEKDAYS.map((d) => (
              <span key={d} className="grid h-5 place-items-center text-[9.5px] font-semibold text-white/40">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {grid.map((d) => {
              const key = toKey(d);
              const inMonth = d.getMonth() === month.getMonth();
              const selected = key === value;
              const isToday = key === todayKey;
              const blocked = outOfRange(key);
              return (
                <button
                  key={key}
                  type="button"
                  disabled={blocked}
                  aria-current={isToday ? "date" : undefined}
                  aria-pressed={selected}
                  onClick={() => commit(key)}
                  className={`grid h-6 place-items-center rounded-md text-[10.5px] tabular-nums transition-colors ${
                    blocked
                      ? "cursor-not-allowed text-white/15"
                      : selected
                        ? "bg-[#C9A24D] font-bold text-[#17140C] cursor-pointer"
                        : `cursor-pointer hover:bg-white/[0.08] ${
                            inMonth ? "text-white/85" : "text-white/25"
                          } ${isToday ? "font-bold text-[#E5C158] ring-1 ring-inset ring-[#C9A24D]/45" : ""}`
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex items-center justify-between border-t border-white/[0.07] pt-1.5">
            <button
              type="button"
              onClick={() => { if (clearable) { onChange(""); setOpen(false); } }}
              disabled={!clearable || !value}
              className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white/80 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => commit(todayKey)}
              disabled={outOfRange(todayKey)}
              className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#C9A24D] transition-colors hover:bg-[#C9A24D]/10 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NavButton({
  children, label, onClick,
}: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-6 place-items-center rounded-md text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
    >
      {children}
    </button>
  );
}

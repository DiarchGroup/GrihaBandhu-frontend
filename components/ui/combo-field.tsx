"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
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

// Which options a query offers. Exported for tests: matching on both the id and
// the label is the rule that lets a user type either "cement" or "cement-opc-53".
// `searching` is false while a strict field is displaying its selection — the
// shown label would otherwise filter the list down to just itself.
export function filterOptions(
  options: readonly SelectOption[],
  query: string,
  searching = true,
): readonly SelectOption[] {
  const q = query.trim().toLowerCase();
  if (!q || !searching) return options;
  return options.filter(
    (o) => o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q),
  );
}

// A typable SelectField: the suggestion list filters as you type. Replaces a
// native <input list=…>, whose datalist popup is drawn by the OS and can't be
// themed to match the dark admin forms.
//
// Two modes:
//   free (default) — the typed text *is* the value; the list only suggests.
//   strict         — `value` is an option id and the box shows that option's
//                    label. Typing filters the list without committing, so only
//                    a real pick changes the value. Use when the value is an id
//                    the user shouldn't have to type.
export default function ComboField({
  value, options, placeholder = "Select…", disabled, ariaLabel,
  maxLength, strict = false, clearable = false,
  emptyLabel = "No matches", onChange,
}: {
  value: string;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  maxLength?: number;
  /** Restrict the value to an option id and display its label. */
  strict?: boolean;
  /** strict only: offer an inline button to reset the selection. */
  clearable?: boolean;
  emptyLabel?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  // strict only: what's typed in the box, kept apart from the committed value.
  // null means "not editing", so the selected option's label is shown instead.
  const [draft, setDraft] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value],
  );

  // In strict mode the box shows the selection unless the user is mid-search.
  const text = strict ? (draft ?? selected?.label ?? "") : value;
  const searching = strict ? draft !== null : true;

  const matches = useMemo(
    () => filterOptions(options, text, searching),
    [options, text, searching],
  );

  const rowCount = matches.length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        // Drop the half-typed search so the box snaps back to the selection.
        setDraft(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Keep the highlight inside the list as it shrinks while typing.
  useEffect(() => {
    setActiveIndex((i) => (i >= rowCount ? Math.max(0, rowCount - 1) : i));
  }, [rowCount]);

  // Open with the current selection highlighted rather than the first row.
  useEffect(() => {
    if (!open || !strict || draft !== null) return;
    const i = matches.findIndex((o) => o.value === value);
    if (i >= 0) setActiveIndex(i);
  }, [open, strict, draft, matches, value]);

  // Keep the highlighted row in view when arrowing through a long list.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLLIElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  useEffect(() => { if (disabled) { setOpen(false); setDraft(null); } }, [disabled]);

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

  const close = () => { setOpen(false); setDraft(null); };

  const commit = (index: number) => {
    if (index < matches.length) onChange(matches[index].value);
    close();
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
        if (open) { e.preventDefault(); close(); }
        break;
      case "Tab":
        close();
        break;
    }
  };

  const showClear = strict && clearable && !disabled && (value !== "" || draft !== null);

  return (
    <div ref={rootRef} className="relative">
      <div
        className={`flex h-10 w-full items-center gap-1 rounded-xl border bg-[#131211] pl-3.5 pr-2 transition-colors ${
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
          value={text}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => {
            if (strict) setDraft(e.target.value);
            else onChange(e.target.value);
            setActiveIndex(0);
            if (!open) { decideDirection(); setOpen(true); }
          }}
          onFocus={() => { decideDirection(); setOpen(true); }}
          onKeyDown={onKeyDown}
          // Selecting the label on focus means typing replaces it rather than
          // appending into the middle of the previous choice.
          onClick={() => { if (strict && draft === null) inputRef.current?.select(); }}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-[#F3EEE6] outline-none placeholder:text-[#5F5A55]"
        />
        {showClear && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear selection"
            onMouseDown={(e) => {
              // mousedown + preventDefault: the input's blur would otherwise
              // close the list and swallow the click.
              e.preventDefault();
              onChange("");
              close();
            }}
            className="grid size-6 shrink-0 place-items-center rounded-md text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "Close list" : "Open list"}
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            if (open) { close(); }
            else { decideDirection(); setOpen(true); }
            inputRef.current?.focus();
          }}
          className="grid size-6 shrink-0 place-items-center rounded-md text-white/50 transition-colors hover:text-white cursor-pointer"
        >
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          // Caps at ~6 rows and scrolls; z-index clears the modal's own layers.
          className={`no-scrollbar absolute left-0 right-0 z-[120] max-h-[228px] overflow-y-auto rounded-xl border border-white/[0.09] bg-[#1A1918] p-1 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85)] ${
            dropUp ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          {rowCount === 0 ? (
            // Kept open rather than hidden: a vanished list reads as a broken
            // control, where an explicit row explains the empty state.
            <li className="px-2.5 py-2 text-[12.5px] text-white/45">{emptyLabel}</li>
          ) : (
            matches.map((opt, i) => {
              const isSelected = strict
                ? opt.value === value
                : opt.value.toLowerCase() === text.trim().toLowerCase();
              return (
                <li
                  key={opt.value}
                  role="option"
                  data-index={i}
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(i)}
                  // mousedown, not click: the input's blur would close the list first.
                  onMouseDown={(e) => { e.preventDefault(); commit(i); }}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors ${
                    isSelected ? "font-semibold text-[#C9A24D]" : "text-white/80"
                  } ${i === activeIndex ? "bg-white/[0.07]" : ""}`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="size-3.5 shrink-0 text-[#C9A24D]" strokeWidth={2.5} />
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

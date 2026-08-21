"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2, X, Loader2 } from "lucide-react";

// Shared destructive-confirm modal for every admin delete flow.
// Dark card, gold hairline, centred red medallion, paired full-width actions.
export function ConfirmDeleteModal({
  title = "Sure you want to delete this project?",
  body,
  details,
  eyebrow,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  error,
  busy = false,
  onCancel,
  onConfirm,
}: {
  title?: string;
  body: React.ReactNode;
  /** Itemised list of what the delete removes, shown in a panel below body. */
  details?: string[];
  eyebrow?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  error?: string | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  // Portalled to <body> so an ancestor with a transform/filter can't become
  // the containing block and knock the fixed overlay off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Esc closes, matching the backdrop click. Ignored mid-delete.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px] animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative w-full max-w-[560px] rounded-[20px] border border-[#C9A24D]/40 bg-[#131211] px-6 pb-6 pt-7 text-center shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),0_0_24px_-12px_rgba(201,162,77,0.35)] animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 grid size-6 place-items-center rounded-full border border-white/[0.10] text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 cursor-pointer"
        >
          <X className="size-3" strokeWidth={2} />
        </button>

        {eyebrow && (
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">{eyebrow}</p>
        )}

        <span className="mx-auto grid size-[52px] place-items-center rounded-full bg-[#F04438]/12 ring-1 ring-inset ring-[#F04438]/20">
          <Trash2 className="size-5 text-[#F04438]" strokeWidth={1.75} />
        </span>

        <h3 className="mt-4 font-[Canela,serif] text-[17px] font-bold leading-snug text-white!">{title}</h3>
        <p className="mx-auto mt-2.5 max-w-[460px] text-[13px] leading-relaxed text-white/55">{body}</p>

        {/* Itemised so the scope is scannable rather than buried in a sentence. */}
        {details && details.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#F04438]/20 bg-[#F04438]/[0.05] px-4 py-3.5 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F87171]/80">
              This will also delete
            </p>
            <ul className="mt-2.5 grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
              {details.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12.5px] leading-snug text-white/65">
                  <span className="mt-[6px] size-1 shrink-0 rounded-full bg-[#F87171]/70" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && <p className="mt-3 text-[12.5px] font-medium text-[#F04438]">{error}</p>}

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#EF4444] px-3 text-[12.5px] font-bold text-white transition-colors hover:bg-[#DC2626] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            {confirmLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-10 flex-1 rounded-full border border-white/[0.10] bg-[#1B1A19] px-3 text-[12.5px] font-bold text-white/85 transition-colors hover:bg-[#232120] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

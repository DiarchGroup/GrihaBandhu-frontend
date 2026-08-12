"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Download,
  Eye,
  Sparkles,
  HardHat,
  Maximize2,
  Copy,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type DrawingDetail = {
  label: string;
  value: string;
  mono?: boolean;
  // Stacks the value under its label — for long unbroken strings (IDs, session
  // keys) that have no room to sit beside the label.
  wide?: boolean;
};

export type DrawingDetailGroup = {
  title: string;
  rows: DrawingDetail[];
};

// Mono values here are IDs and session keys — things you copy to paste into a
// ticket or a query, so clicking one copies it.
function CopyValue({ value, wide }: { value: string; wide?: boolean }) {
  const [copied, setCopied] = useState(false);

  // Clipboard needs a secure context; fall back to selecting the text so the
  // value is still reachable over plain http.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      title={`${value} — click to copy`}
      className={cn(
        "group/copy inline-flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-white/[0.06] cursor-pointer",
        // Narrow values sit right-aligned with their row; wide ones fill it.
        wide ? "-mx-1.5 w-full text-left" : "-my-0.5 justify-end"
      )}
    >
      {/* Icon leads the value. Slot keeps its width whether or not the icon is
          showing, so the value doesn't shift sideways on row hover. */}
      {copied ? (
        <Check className="size-3 shrink-0 text-[#6EE7B7]" />
      ) : (
        <Copy className="size-3 shrink-0 text-white/35 opacity-0 transition-opacity group-hover/row:opacity-100" />
      )}
      {/* Narrow values must NOT truncate: the <dd> is sized to the text, so a
          `truncate` flex child collapses to ~0px and the value vanishes.
          Only the wide (stacked) variant has room to wrap. */}
      <span className={cn("min-w-0", wide ? "break-all" : "whitespace-nowrap")}>
        {value}
      </span>
    </button>
  );
}

// Full-record view for a drawing card. Everything the card omits — ID, revision,
// dates, file facts, session — lives here, so the grid stays scannable and this
// stays the single place that shows the whole row.
export default function DrawingDetailModal({
  title,
  subtitle,
  thumb,
  fileUrl,
  isAiPlanner,
  groups,
  footer,
  onClose,
}: {
  title: string;
  subtitle?: string;
  thumb: string | null;
  fileUrl: string;
  isAiPlanner: boolean;
  groups: DrawingDetailGroup[];
  footer?: React.ReactNode;
  onClose: () => void;
}) {
  // Portalled to <body> so an ancestor transform/filter can't become the
  // containing block and knock the fixed overlay off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    // Lock the page behind the modal; the sheet scrolls on its own.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-[3px] animate-[fadeIn_0.14s_ease-out] sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative my-auto w-full max-w-[900px] overflow-hidden rounded-[26px] border border-[#C9923B]/70 bg-[#121214] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.85),0_0_38px_-4px_rgba(201,146,59,0.28)] animate-[popIn_0.16s_cubic-bezier(0.16,1,0.3,1)]">
        {/* minmax(0,…) on both tracks: without it the long mono IDs set an
            implicit min-content floor and shove the record pane past the edge. */}
        <div className="grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          {/* Preview pane */}
          <div className="relative flex min-h-[260px] min-w-0 flex-col items-center justify-center gap-3 overflow-hidden border-b border-[#C9923B]/25 bg-[#0D0C0B] p-5 md:max-h-[min(90vh,860px)] md:border-b-0 md:border-r">
            {/* Faint grid, so a white line drawing reads as a drawing on a
                drafting ground rather than a floating cut-out. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:linear-gradient(to_right,#252320_1px,transparent_1px),linear-gradient(to_bottom,#252320_1px,transparent_1px)] [background-size:22px_22px]"
            />
            {thumb ? (
              <>
                <img
                  src={thumb}
                  alt={title}
                  className={cn(
                    // min-h-0 + flex-shrink lets the image give way inside the
                    // capped pane instead of pushing the "Full size" chip out.
                    "relative min-h-0 w-auto max-w-full shrink rounded-[14px] object-contain",
                    isAiPlanner
                      // Keeps its white sheet — line drawings are unreadable on
                      // a dark ground.
                      ? "bg-white p-2 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.7)] ring-1 ring-inset ring-[#C9923B]/30"
                      : "shadow-[0_10px_30px_-12px_rgba(0,0,0,0.7)]"
                  )}
                />
                {fileUrl ? (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    // Inline colour: the global `a { color: inherit }` rule wins
                    // over a text-* utility.
                    style={{ color: "#ffffff" }}
                    className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#C9923B]/60 bg-[#161514]/90 px-3 py-1.5 text-[11px] font-semibold backdrop-blur-xl transition-colors hover:bg-[#1D1B19]"
                  >
                    <Maximize2 className="size-3" /> Full size
                  </a>
                ) : null}
              </>
            ) : (
              <div className="relative flex flex-col items-center text-white/40">
                <HardHat className="mb-2 size-10 text-white/20" />
                <span className="text-[12px] font-medium">No preview available</span>
              </div>
            )}
          </div>

          {/* Record pane. Fixed-height column on desktop: the header and the
              action bar stay put and only the record list scrolls. */}
          <div className="flex min-w-0 flex-col md:max-h-[min(90vh,860px)]">
            {/* Header */}
            <div className="shrink-0 border-b border-white/[0.08] px-6 pb-4 pt-5 md:px-7">
              {/* Close sits on the title row now that the status/category chips
                  are gone — status lives in the record list below. In flow, not
                  absolute: an absolute button over a scrolling pane got clipped. */}
              <div className="flex items-start gap-3">
                {/* Inline colour: `.dashboard-portal h2` outranks a utility class. */}
                <h2
                  className="min-w-0 flex-1 font-header text-[22px] leading-tight tracking-[-0.02em] md:text-[25px]"
                  style={{ color: "#C9923B" }}
                >
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-white/[0.09] bg-[#17161A] text-white/60 transition-colors hover:border-[#C9A24D]/45 hover:bg-[#1D1B19] hover:text-[#C9A24D] cursor-pointer"
                >
                  <X className="size-3.5" strokeWidth={2} />
                </button>
              </div>
              {subtitle ? (
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/55">
                  {subtitle}
                </p>
              ) : null}
            </div>

            {/* The full record. Scrolls independently so the actions never move.
                Grouped rather than one flat list — eleven undifferentiated rows
                give the eye nowhere to land. The bottom mask fades the cut-off
                row so a mid-row slice reads as "more below", not as breakage. */}
            <div
              className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-6 py-1 md:px-7 [mask-image:linear-gradient(to_bottom,transparent,#000_14px,#000_calc(100%-18px),transparent)]"
              tabIndex={0}
            >
              {groups.map((group) => (
                <section key={group.title} className="py-3">
                  <h3
                    className="mb-1 text-[9px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: "rgba(201,162,77,0.7)" }}
                  >
                    {group.title}
                  </h3>
                  <dl className="divide-y divide-white/[0.07]">
                    {group.rows.map((row) => (
                      <div
                        key={row.label}
                        className={cn(
                          "group/row py-2",
                          row.wide
                            ? "block"
                            : "flex items-baseline justify-between gap-4"
                        )}
                      >
                        <dt className="shrink-0 text-[10.5px] font-medium text-white/45">
                          {row.label}
                        </dt>
                        <dd
                          className={cn(
                            "min-w-0 text-[12px] font-medium text-white",
                            row.wide ? "mt-1" : "text-right",
                            row.mono && "font-mono text-[11.5px]"
                          )}
                        >
                          {row.mono ? (
                            <CopyValue value={row.value} wide={row.wide} />
                          ) : (
                            <span className="block truncate" title={row.value}>
                              {row.value}
                            </span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>

            <div className="shrink-0 border-t border-white/[0.08] bg-[#121214] px-6 py-4 md:px-7">
              <div className="flex items-center gap-2">
              {fileUrl ? (
                <>
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full bg-[#C9923B] text-[12.5px] font-semibold text-black shadow-[0_4px_14px_rgba(201,146,59,0.25)] transition-colors hover:bg-[#D8A24A]"
                  >
                    <Eye className="size-3.5 shrink-0 text-black" />
                    <span className="text-black">Preview</span>
                  </a>
                  <a
                    href={fileUrl}
                    download
                    // Inline colour: the global `a { color: inherit }` rule wins
                    // over a text-* utility, same as the sidebar's Upgrade link.
                    style={{ color: "#ffffff" }}
                    className="flex h-10 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full border border-white/[0.09] bg-[#17161A] text-[12.5px] font-medium transition-colors hover:border-[#C9A24D]/45 hover:bg-[#1D1B19]"
                  >
                    <Download className="size-3.5 shrink-0" /> Save
                  </a>
                </>
              ) : (
                <span className="flex h-10 flex-1 items-center justify-center rounded-full border border-white/[0.08] bg-[#17161A] text-[12.5px] font-medium text-white/30">
                  No file attached
                </span>
              )}
              {isAiPlanner ? (
                <a
                  href="/ai-planner"
                  style={{ color: "#ffffff" }}
                  className="flex h-10 flex-1 basis-0 items-center justify-center gap-1.5 rounded-full border border-white/[0.09] bg-[#17161A] text-[12.5px] font-medium transition-colors hover:border-[#C9A24D]/45 hover:bg-[#1D1B19]"
                >
                  <Sparkles className="size-3.5 shrink-0" /> Studio
                </a>
              ) : null}
              </div>

              {/* Host slots the on-demand drawing tiles here for floor plans. */}
              {footer}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

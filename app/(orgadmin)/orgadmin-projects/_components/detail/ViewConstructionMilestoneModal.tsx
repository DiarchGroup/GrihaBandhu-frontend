"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import type { ConstructionMilestone } from "@/lib/projects";

type ViewConstructionMilestoneModalProps = {
  open: boolean;
  milestone: ConstructionMilestone | null;
  onClose: () => void;
};

const STATUS_STYLES: Record<string, string> = {
  Completed: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/25",
  "In Progress": "bg-[#FACC15]/10 text-[#FACC15] ring-[#FACC15]/30",
  "Not Started": "bg-white/[0.05] text-white/45 ring-white/[0.10]",
};

const STATUS_DOT: Record<string, string> = {
  Completed: "bg-[#22C55E]",
  "In Progress": "bg-[#FACC15]",
  "Not Started": "bg-white/40",
};

export default function ViewConstructionMilestoneModal({
  open,
  milestone,
  onClose,
}: ViewConstructionMilestoneModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || !mounted || !milestone) {
    return null;
  }

  const status = milestone.status || "Not Started";

  const statusStyle =
    STATUS_STYLES[status] ??
    "bg-white/[0.05] text-white/45 ring-white/[0.10]";

  const statusDot = STATUS_DOT[status] ?? "bg-white/40";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Construction milestone details"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[480px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] animate-[fadeIn_0.15s_ease-out] sm:h-auto sm:max-h-[90vh] sm:rounded-3xl">
        {/* Golden top-edge glow */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent"
        />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE]"
        >
          <X className="size-[18px]" />
        </button>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-5 pb-6 sm:p-6">
          {/* Header */}
          <div className="mb-6 flex items-center pr-12">
            <div>
              <h2 className="font-[Canela,serif] text-[19px] font-semibold leading-tight text-white">
                Construction milestone details
              </h2>

              <p className="mt-1 text-xs text-white/45">
                View the selected construction milestone.
              </p>
            </div>
          </div>

          {/* Milestone title */}
          <div className="mb-5 rounded-xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-5 py-4">
            <p className="text-[12px] text-white/55">
              Milestone title
            </p>

            <h3 className="mt-1 break-words font-[Canela,serif] text-[22px] font-bold leading-snug text-white">
              {milestone.title || "Untitled milestone"}
            </h3>

            <div className="mt-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${statusStyle}`}
              >
                <span className={`size-1.5 rounded-full ${statusDot}`} />
                {status}
              </span>
            </div>
          </div>

          {/* Details table — no icons */}
          <dl className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#131211] px-4">
            <Row
              label="Due date"
              value={milestone.date_label || "—"}
            />

            <div className="flex items-center justify-between gap-6 py-3">
              <dt className="shrink-0 text-[12.5px] text-white/55">
                Status
              </dt>

              <dd className="min-w-0 text-right">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${statusStyle}`}
                >
                  <span className={`size-1.5 rounded-full ${statusDot}`} />
                  {status}
                </span>
              </dd>
            </div>

            <Row
              label="Sort order"
              value={milestone.sort_order}
            />

            <Row
              label="Milestone ID"
              value={milestone.id}
              mono
            />
          </dl>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string | number;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <dt className="shrink-0 text-[12.5px] text-white/55">
        {label}
      </dt>

      <dd
        className={`min-w-0 break-all text-right text-[13px] font-semibold text-[#F3EEE6] ${
          mono ? "font-mono text-[11.5px]" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

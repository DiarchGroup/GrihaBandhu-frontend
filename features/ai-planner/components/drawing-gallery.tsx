"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Download, Image as ImageIcon, Maximize2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { isDemoProject } from "@/lib/demo";
import {
  DRAWING_TYPE_LABELS,
  type DrawingType,
  type PlannerDrawing,
} from "../lib/api";

const TYPE_TONE: Record<DrawingType, string> = {
  "floor-plan": "bg-[#241E12] text-[#C9A24D]",
  electrical: "bg-[#B45309]/10 text-[#B45309]",
  plumbing: "bg-[#0E7490]/10 text-[#0E7490]",
  vastu: "bg-[#D4A34A]/15 text-[#8A6520]",
  elevation: "bg-[#4C1D95]/10 text-[#4C1D95]",
};

export function DrawingGallery({
  drawings,
  projectName,
  onGenerate,
  canGenerate,
  isDrawing,
  isDemo,
  projectId,
}: {
  drawings: PlannerDrawing[];
  projectName: string;
  onGenerate: () => void;
  canGenerate: boolean;
  isDrawing?: boolean;
  isDemo?: boolean;
  projectId?: string;
}) {
  const isDemoMode = isDemo ?? isDemoProject(projectId);
  const [filter, setFilter] = useState<DrawingType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  const chips = useMemo(() => {
    const counts = new Map<DrawingType, number>();
    for (const drawing of drawings) {
      counts.set(drawing.drawingType, (counts.get(drawing.drawingType) ?? 0) + 1);
    }
    return [...counts.entries()];
  }, [drawings]);

  const visible = useMemo(
    () => (filter ? drawings.filter((d) => d.drawingType === filter) : drawings),
    [drawings, filter]
  );

  // Changing the filter must not leave the main view pointing past the end.
  useEffect(() => setActiveIndex(0), [filter]);

  if (drawings.length === 0) {
    if (isDrawing) {
      return (
        <div className="bg-[#121214] rounded-[28px] border border-[#C9923B]/20 p-10 flex flex-col items-center text-center gap-4">
          <div className="size-12 rounded-full border border-white/10 flex items-center justify-center bg-black/40 shadow-inner">
            <ImageIcon className="size-5 text-white/30 animate-pulse" />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-white">
              Drafting floor plans...
            </p>
            <p className="text-[13px] text-white/50 mt-1">
              Please wait while the AI generates architectural drawings for your plan.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-[#121214] rounded-[28px] border border-[#C9923B]/45 p-10 flex flex-col items-center text-center gap-3">
        <div className="size-12 rounded-full bg-zinc-50 flex items-center justify-center">
          <ImageIcon className="size-5 text-white/40" />
        </div>
        <div>
          <p className="text-[14px] font-semibold text-white">
            No drawings were generated for this plan.
          </p>
          <p className="text-[13px] text-white/50 mt-1">
            The written plan is above. Drawings need the image model configured.
          </p>
        </div>
        {canGenerate && (
          <button
            type="button"
            onClick={onGenerate}
            className="mt-1 h-10 px-5 rounded-full bg-gradient-to-b from-[#E3C077] to-[#C9923B] text-black text-[12.5px] font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="size-4 text-[#D4A34A]" />
            Try generating again
          </button>
        )}
      </div>
    );
  }

  const active = visible[activeIndex] ?? visible[0];

  return (
    <div className="space-y-4 animate-fadeIn">
      {chips.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <FilterChip
            label={`All (${drawings.length})`}
            active={filter === null}
            onClick={() => setFilter(null)}
          />
          {chips.map(([type, count]) => (
            <FilterChip
              key={type}
              label={`${DRAWING_TYPE_LABELS[type]} (${count})`}
              active={filter === type}
              onClick={() => setFilter(type)}
            />
          ))}
        </div>
      )}

      {active && (
        <figure className="relative bg-[#121214] rounded-[28px] border border-[#C9923B]/45 overflow-hidden group">
          {/* Wider ratio plus a viewport cap: a bare aspect ratio grows with the
              full-width canvas, which made the plan taller than the screen. */}
          <div className="aspect-[16/9] max-h-[65vh] w-full bg-[#0E0E0F] flex items-center justify-center">
            {broken[active.id] ? (
              <div className="flex flex-col items-center gap-2 text-center px-6">
                <AlertTriangle className="size-5 text-[#B45309]" />
                <p className="text-[13px] text-white/50">
                  This drawing couldn&apos;t be loaded.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setBroken((prev) => ({ ...prev, [active.id]: false }))
                  }
                  className="text-[12px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
                >
                  Reload
                </button>
              </div>
            ) : (
              // object-contain, not cover: a cropped floor plan is useless.
              // Plain <img> with a same-origin path, so wos_session rides along
              // and <a download> below works.
              <img
                src={active.src}
                alt={`${active.floor} ${DRAWING_TYPE_LABELS[active.drawingType]}`}
                className="h-full w-full object-contain"
                onError={() => setBroken((prev) => ({ ...prev, [active.id]: true }))}
              />
            )}
          </div>

          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {isDemoMode ? (
              <button
                type="button"
                disabled
                title="Download is disabled in Demo Project mode"
                className="size-9 rounded-full border border-white/10 bg-black/50 backdrop-blur-md flex items-center justify-center shadow-md text-white/30 cursor-not-allowed opacity-50"
              >
                <Download className="size-4" />
              </button>
            ) : (
              <a
                href={active.src}
                download={downloadName(projectName, active)}
                title="Download PNG"
                className="size-9 rounded-full border border-white/12 bg-black/55 backdrop-blur-md flex items-center justify-center shadow-md text-white/70 hover:text-[#C9A24D] hover:border-[#C9923B]/50 hover:scale-110 transition-transform cursor-pointer"
              >
                <Download className="size-4" />
              </a>
            )}
            {/* The browser's own image viewer is the lightbox. */}
            <a
              href={active.src}
              target="_blank"
              rel="noreferrer"
              title="Open full size"
              className="size-9 rounded-full border border-white/12 bg-black/55 backdrop-blur-md flex items-center justify-center shadow-md text-white/70 hover:text-[#C9A24D] hover:border-[#C9923B]/50 hover:scale-110 transition-transform cursor-pointer"
            >
              <Maximize2 className="size-4" />
            </a>
          </div>

          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pb-4 pt-10 flex items-center gap-2">
            <span className="text-[13px] font-semibold text-white">
              {active.floor || "Drawing"}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-black/70 backdrop-blur-sm",
                TYPE_TONE[active.drawingType]
              )}
            >
              {DRAWING_TYPE_LABELS[active.drawingType]}
            </span>
          </figcaption>
        </figure>
      )}

      {/* no-scrollbar hides the OS scrollbar, which renders light and boxy under
          the dark thumbnails; the fade below stands in as the "there's more" cue. */}
      {visible.length > 1 && (
        <div className="relative">
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {visible.map((drawing, index) => (
              <button
                key={drawing.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                title={`${drawing.floor} — ${DRAWING_TYPE_LABELS[drawing.drawingType]}`}
                className={cn(
                  "shrink-0 w-28 aspect-[4/3] rounded-[14px] overflow-hidden border bg-[#0E0E0F] group transition-all cursor-pointer",
                  index === activeIndex
                    ? "border-[#C9923B] ring-1 ring-[#C9923B]"
                    : "border-zinc-800 hover:border-[#C9923B]/50"
                )}
              >
                <img
                  src={drawing.src}
                  alt=""
                  className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </button>
            ))}
          </div>

          {/* Fade marking the scrollable edge. */}
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#0A0A0B] to-transparent" />
        </div>
      )}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3.5 py-1.5 rounded-full text-[11.5px] font-bold transition-all",
        active
          ? "bg-[#241E12] text-[#C9A24D] border border-[#C9923B]/50"
          : "text-white/50 hover:text-white"
      )}
    >
      {label}
    </button>
  );
}

function downloadName(projectName: string, drawing: PlannerDrawing): string {
  return `${[projectName, drawing.floor, drawing.drawingType]
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.png`;
}

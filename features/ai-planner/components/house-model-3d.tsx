"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Layers, Move3d, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FeasibilityFloor } from "../lib/feasibility";
import { layoutFloors, type PlacedRoom } from "../lib/massing-layout";

const FLOOR_HEIGHT_FT = 10;
// Walls of the floor being inspected are cut low so its rooms are visible.
const CUTAWAY_WALL_FT = 3;
const DEFAULT_VIEW = { tilt: 58, spin: -35 };

type Tone = { face: string; wall: string };

function toneFor(room: PlacedRoom): Tone {
  const n = room.name.toLowerCase();
  if (/pool/.test(n)) return { face: "rgba(56,152,214,0.75)", wall: "transparent" };
  if (room.openAir) return { face: "rgba(92,160,98,0.55)", wall: "transparent" };
  if (/bath|toilet|powder|wash/.test(n)) return { face: "rgba(94,170,168,0.65)", wall: "rgba(94,170,168,0.35)" };
  if (/kitchen|dining/.test(n)) return { face: "rgba(214,140,82,0.6)", wall: "rgba(214,140,82,0.32)" };
  if (/bed/.test(n)) return { face: "rgba(201,162,77,0.6)", wall: "rgba(201,162,77,0.32)" };
  if (/living|lounge|hall/.test(n)) return { face: "rgba(232,205,150,0.55)", wall: "rgba(232,205,150,0.3)" };
  return { face: "rgba(170,160,190,0.55)", wall: "rgba(170,160,190,0.3)" };
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

export function HouseModel3D({
  floors,
  plotWidth,
  plotDepth,
}: {
  floors: FeasibilityFloor[];
  plotWidth: number;
  plotDepth: number;
}) {
  const placed = useMemo(
    () => layoutFloors(floors, plotWidth, plotDepth),
    [floors, plotWidth, plotDepth],
  );
  // null = whole house; otherwise floors up to and including this index.
  const [focus, setFocus] = useState<number | null>(null);
  const [exploded, setExploded] = useState(false);
  const [view, setView] = useState(DEFAULT_VIEW);
  const [touched, setTouched] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const drag = useRef<{ x: number; y: number; tilt: number; spin: number } | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(320);
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Slow turntable until the user takes over.
  useEffect(() => {
    if (touched || reducedMotion) return;
    const id = window.setInterval(
      () => setView((v) => ({ ...v, spin: v.spin + 0.25 })),
      40,
    );
    return () => window.clearInterval(id);
  }, [touched, reducedMotion]);

  const plotPx = Math.min(frameWidth * (frameWidth < 520 ? 0.72 : 0.6), 420);
  const scale = plotPx / Math.max(plotWidth, plotDepth);
  const gap = exploded ? 1.8 : 1;
  const floorPx = FLOOR_HEIGHT_FT * scale;
  const visible = focus === null ? placed : placed.slice(0, focus + 1);
  // Sized for the whole house so the frame does not jump when picking a floor.
  const stackPx = placed.length * floorPx * gap * 0.85;
  const frameHeight = Math.round(plotPx * 0.8 + stackPx + 48);
  const plotCenterY = frameHeight / 2 + stackPx / 2 - 8;

  function onPointerDown(e: React.PointerEvent) {
    setTouched(true);
    drag.current = { x: e.clientX, y: e.clientY, ...view };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const start = drag.current;
    if (!start) return;
    setView({
      spin: start.spin + (e.clientX - start.x) * 0.5,
      tilt: Math.min(80, Math.max(25, start.tilt - (e.clientY - start.y) * 0.3)),
    });
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const step = { ArrowLeft: [0, -10], ArrowRight: [0, 10], ArrowUp: [-5, 0], ArrowDown: [5, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    setTouched(true);
    setView((v) => ({
      tilt: Math.min(80, Math.max(25, v.tilt + step[0])),
      spin: v.spin + step[1],
    }));
  }

  return (
    <div className="rounded-2xl border border-white/5 bg-[#0d0d0f] overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
        <button
          type="button"
          onClick={() => setFocus(null)}
          className={chip(focus === null)}
        >
          Whole house
        </button>
        {placed.map((f, i) => (
          <button
            key={f.floor}
            type="button"
            onClick={() => setFocus(i)}
            className={chip(focus === i)}
          >
            {f.floor}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExploded((x) => !x)}
            className={chip(exploded)}
            aria-pressed={exploded}
          >
            <Layers className="size-3.5" /> Explode
          </button>
          <button
            type="button"
            onClick={() => {
              setView(DEFAULT_VIEW);
              setTouched(true);
            }}
            className={chip(false)}
            aria-label="Reset view"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={frameRef}
        role="img"
        tabIndex={0}
        aria-label={`3D massing model of a ${placed.length}-floor house on a ${plotWidth} by ${plotDepth} foot plot. Drag or use arrow keys to rotate.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="relative w-full select-none touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/50"
        style={{ height: frameHeight, perspective: 1400 }}
      >
        <div
          className="absolute left-1/2"
          style={{
            top: plotCenterY,
            width: plotWidth * scale,
            height: plotDepth * scale,
            marginLeft: -(plotWidth * scale) / 2,
            marginTop: -(plotDepth * scale) / 2,
            transformStyle: "preserve-3d",
            transform: `rotateX(${view.tilt}deg) rotateZ(${view.spin}deg)`,
            transition: drag.current ? "none" : "transform 60ms linear",
          }}
        >
          {/* Plot with a 5 ft grid */}
          <div
            className="absolute inset-0 rounded-sm border border-[#C9A24D]/40"
            style={{
              background:
                "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px) 0 0 / " +
                `${5 * scale}px ${5 * scale}px, linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px) 0 0 / ${5 * scale}px ${5 * scale}px, #1a1f17`,
            }}
          />
          {visible.map((floor, i) => {
            const isTop = focus !== null && i === visible.length - 1;
            const z = i * floorPx * gap + 1;
            const wallFt = isTop ? CUTAWAY_WALL_FT : FLOOR_HEIGHT_FT;
            return (
              <div
                key={floor.floor}
                className="absolute inset-0"
                style={{ transformStyle: "preserve-3d", transform: `translateZ(${z}px)` }}
              >
                {floor.rooms.map((room, j) => (
                  <RoomBox
                    key={`${room.name}-${j}`}
                    room={room}
                    scale={scale}
                    wallPx={wallFt * scale}
                    dim={focus !== null && !isTop}
                    showLabel={isTop || (focus === null && i === visible.length - 1)}
                  />
                ))}
              </div>
            );
          })}
        </div>

        <div className="pointer-events-none absolute bottom-3 left-4 flex items-center gap-1.5 text-[11px] text-white/40">
          <Move3d className="size-3.5" /> Drag to rotate · {plotWidth} × {plotDepth} ft plot
        </div>
      </div>

      <p className="px-4 pb-4 text-[11px] leading-relaxed text-white/40">
        Massing model drawn from the plan's room sizes, to show scale and stacking. Room positions are
        illustrative; your AI floor plans show the actual arrangement.
      </p>
    </div>
  );
}

function chip(active: boolean): string {
  return cn(
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors cursor-pointer",
    active
      ? "border-[#C9A24D]/60 bg-[#C9A24D]/15 text-[#E8CD96]"
      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
  );
}

function RoomBox({
  room,
  scale,
  wallPx,
  dim,
  showLabel,
}: {
  room: PlacedRoom;
  scale: number;
  wallPx: number;
  dim: boolean;
  showLabel: boolean;
}) {
  const tone = toneFor(room);
  const w = room.w * scale;
  const d = room.d * scale;
  const walls = !room.openAir;
  const wallStyle: React.CSSProperties = {
    position: "absolute",
    background: tone.wall,
    border: "1px solid rgba(255,255,255,0.18)",
    backfaceVisibility: "visible",
  };

  return (
    <div
      className="absolute"
      style={{
        left: room.x * scale,
        top: room.y * scale,
        width: w,
        height: d,
        transformStyle: "preserve-3d",
        opacity: dim ? 0.35 : 1,
      }}
    >
      <div
        className="absolute inset-0 flex items-center justify-center overflow-hidden text-center"
        style={{ background: tone.face, outline: "1px solid rgba(0,0,0,0.35)" }}
      >
        {showLabel && w > 34 && d > 18 && (
          <span className="px-0.5 text-[10px] font-semibold leading-tight text-black/80">
            {room.name}
          </span>
        )}
      </div>
      {walls && (
        <>
          <div style={{ ...wallStyle, left: 0, top: 0, width: w, height: wallPx, transformOrigin: "top", transform: "rotateX(90deg)" }} />
          <div style={{ ...wallStyle, left: 0, top: d, width: w, height: wallPx, transformOrigin: "top", transform: "rotateX(90deg)" }} />
          <div style={{ ...wallStyle, left: 0, top: 0, width: wallPx, height: d, transformOrigin: "left", transform: "rotateY(-90deg)" }} />
          <div style={{ ...wallStyle, left: w, top: 0, width: wallPx, height: d, transformOrigin: "left", transform: "rotateY(-90deg)" }} />
        </>
      )}
    </div>
  );
}

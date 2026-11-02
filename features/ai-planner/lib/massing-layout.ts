import type { FeasibilityFloor } from "./feasibility";

// A room placed on the plot, in feet from the plot's front-left corner.
export type PlacedRoom = {
  name: string;
  x: number;
  y: number;
  w: number;
  d: number;
  openAir: boolean;
};

export type PlacedFloor = { floor: string; rooms: PlacedRoom[] };

// Rooms the plan gave no size for still appear, at a typical size.
const FALLBACK_SIDE_FT = 10;
// Front/side margin so the massing reads as sitting inside the plot.
const MARGIN_FT = 1;

/**
 * Shelf-packs each floor's rooms onto the plot for a massing view. This is an
 * illustration of size and stacking, not an architectural layout: the AI
 * drawings remain the source for where rooms actually go.
 */
export function layoutFloors(
  floors: FeasibilityFloor[],
  plotWidth: number,
  plotDepth: number,
): PlacedFloor[] {
  return floors.map((floor) => ({
    floor: floor.floor,
    rooms: packFloor(floor, plotWidth, plotDepth),
  }));
}

function packFloor(
  floor: FeasibilityFloor,
  plotWidth: number,
  plotDepth: number,
): PlacedRoom[] {
  const usableW = Math.max(1, plotWidth - MARGIN_FT * 2);
  const usableD = Math.max(1, plotDepth - MARGIN_FT * 2);

  // Biggest first packs tighter; the sort is stable so equal rooms keep order.
  const rooms = floor.rooms
    .map((r) => {
      let w = r.widthFt ?? FALLBACK_SIDE_FT;
      let d = r.depthFt ?? FALLBACK_SIDE_FT;
      // Lay the long side along the plot's longer axis.
      if (w > d !== usableW > usableD) [w, d] = [d, w];
      return { name: r.name, w: Math.min(w, usableW), d, openAir: r.openAir };
    })
    .sort((a, b) => b.w * b.d - a.w * a.d);

  const placed: PlacedRoom[] = [];
  let x = 0;
  let y = 0;
  let shelfDepth = 0;
  for (const room of rooms) {
    if (x + room.w > usableW + 1e-6) {
      x = 0;
      y += shelfDepth;
      shelfDepth = 0;
    }
    placed.push({ name: room.name, x, y, w: room.w, d: room.d, openAir: room.openAir });
    x += room.w;
    shelfDepth = Math.max(shelfDepth, room.d);
  }

  // Overflowing plans are squeezed to fit so the model stays on the plot; the
  // feasibility checks already tell the user the rooms do not fit.
  const usedDepth = y + shelfDepth;
  const scale = usedDepth > usableD ? usableD / usedDepth : 1;
  // Centre the footprint so the open plot reads as setbacks on every side.
  const usedWidth = Math.max(0, ...placed.map((r) => r.x + r.w));
  const offsetX = MARGIN_FT + (usableW - usedWidth) / 2;
  const offsetY = MARGIN_FT + (usableD - usedDepth * scale) / 2;
  return placed.map((r) => ({
    ...r,
    x: round(offsetX + r.x),
    y: round(offsetY + r.y * scale),
    d: round(r.d * scale),
    w: round(r.w),
  }));
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

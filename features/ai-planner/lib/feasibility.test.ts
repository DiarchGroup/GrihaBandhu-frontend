import { describe, expect, it } from "vitest";
import { toFeasibility } from "./feasibility";
import { layoutFloors } from "./massing-layout";

const RAW = {
  sessionId: "s1",
  plot: { widthFt: 30, depthFt: 40, areaSqft: 1200, assumed: false },
  floors: [
    {
      floor: "Ground floor",
      rooms: [
        { name: "Living room", widthFt: 16, depthFt: 18, areaSqft: 288, openAir: false },
        { name: "Kitchen", widthFt: 10, depthFt: 12, areaSqft: 120, openAir: false },
        { name: "Living", widthFt: null, depthFt: null, areaSqft: null, openAir: false },
      ],
      carpetAreaSqft: 408,
      builtUpAreaSqft: 510,
      openAreaSqft: 0,
    },
  ],
  totals: { carpetAreaSqft: 408, builtUpAreaSqft: 510 },
  groundCoveragePct: 42.5,
  far: 0.43,
  limits: { maxGroundCoveragePct: 65, maxFar: 2, basis: "indicative" },
  timeline: { months: 9, phases: [{ name: "Foundation", months: 1.5 }] },
  checks: [
    { level: "ok", title: "Fits the plot", detail: "…" },
    { level: "bogus", title: "dropped", detail: "" },
  ],
  verdict: "feasible",
  disclaimer: "Indicative only.",
};

describe("toFeasibility", () => {
  it("parses the backend report, with or without a data envelope", () => {
    const report = toFeasibility(RAW);
    expect(report?.plot).toEqual({ widthFt: 30, depthFt: 40, areaSqft: 1200, assumed: false });
    expect(report?.floors[0].rooms[2]).toMatchObject({ widthFt: null, areaSqft: null });
    expect(report?.checks).toEqual([{ level: "ok", title: "Fits the plot", detail: "…" }]);
    expect(toFeasibility({ data: RAW })).toEqual(report);
  });

  it("returns null without a usable plot and falls back to review for an unknown verdict", () => {
    expect(toFeasibility({})).toBeNull();
    expect(toFeasibility({ ...RAW, plot: { widthFt: 0, depthFt: 40 } })).toBeNull();
    expect(toFeasibility({ ...RAW, verdict: "great" })?.verdict).toBe("review");
  });
});

describe("layoutFloors", () => {
  it("places every room inside the plot without overlaps", () => {
    const report = toFeasibility(RAW)!;
    const [floor] = layoutFloors(report.floors, 30, 40);
    expect(floor.rooms).toHaveLength(3);
    for (const r of floor.rooms) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(30);
      expect(r.y + r.d).toBeLessThanOrEqual(40);
    }
    for (const a of floor.rooms)
      for (const b of floor.rooms) {
        if (a === b) continue;
        const overlap =
          a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 &&
          a.y < b.y + b.d - 0.01 && b.y < a.y + a.d - 0.01;
        expect(overlap).toBe(false);
      }
  });

  it("squeezes an overflowing floor to stay on the plot", () => {
    const rooms = Array.from({ length: 8 }, (_, i) => ({
      name: `Bedroom ${i}`, widthFt: 14, depthFt: 16, areaSqft: 224, openAir: false,
    }));
    const [floor] = layoutFloors(
      [{ floor: "Ground", rooms, carpetAreaSqft: 0, builtUpAreaSqft: 0, openAreaSqft: 0 }],
      20,
      25,
    );
    expect(Math.max(...floor.rooms.map((r) => r.y + r.d))).toBeLessThanOrEqual(25);
  });
});

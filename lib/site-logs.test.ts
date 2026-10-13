import { describe, expect, it } from "vitest";
import { toSiteLogs } from "./site-logs";

describe("toSiteLogs", () => {
  it("reads the backend list shape", () => {
    const [log] = toSiteLogs({
      logs: [{
        id: "sitelog_1", logDate: "2026-10-13", summary: " Slab cast ", labourCount: 12,
        weather: "Sunny", photoKeys: ["123e4567-e89b-12d3-a456-426614174000.jpg"], createdAt: "2026-10-13T08:00:00.000Z",
      }],
      total: 1,
    });
    expect(log).toMatchObject({ id: "sitelog_1", summary: "Slab cast", labourCount: 12, weather: "Sunny" });
    expect(log.photoKeys).toHaveLength(1);
  });

  it("drops photo keys that could change the request path", () => {
    const [log] = toSiteLogs({
      logs: [{ id: "a", summary: "x", photoKeys: ["../../users", "a/b.jpg", "ok.png", 7, "x.svg"] }],
    });
    expect(log.photoKeys).toEqual(["ok.png"]);
  });

  it("keeps a zero headcount distinct from an unreported one", () => {
    const logs = toSiteLogs({
      logs: [{ id: "a", summary: "x", labourCount: 0 }, { id: "b", summary: "y", labourCount: null }],
    });
    expect(logs.map((l) => l.labourCount)).toEqual([0, null]);
  });

  it("returns nothing for junk and skips rows without a summary", () => {
    expect(toSiteLogs(null)).toEqual([]);
    expect(toSiteLogs({ logs: [{ id: "a", summary: "  " }, { summary: "no id" }] })).toEqual([]);
  });
});

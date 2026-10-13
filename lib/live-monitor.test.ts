import { describe, expect, it } from "vitest";
import { cameraTitle, isLive, stillFor, toCameras, toLogs, toStats, toToday } from "./live-monitor";

// Captured verbatim from the deployed API for project_6f2e8f54… — the contract
// the tab actually runs against. Note `activityLogs`, not `logs`, and that a
// project can legitimately have no cameras provisioned.
const DEPLOYED_EMPTY = { daysOnSite: 85, cameras: [], activityLogs: [] };

// What GET /projects/:projectId/live-monitor returns for the seeded project
// (site_cameras + site_activity_logs rows).
const PAYLOAD = {
  cameras: [
    { id: "cam-1", name: "Camera 1", location: "Front elevation", status: "live", activeViewers: 2, streamUrl: "/placeholder-stream/front" },
    { id: "cam-2", name: "Camera 2", location: "GF column zone", status: "live", activeViewers: 1, streamUrl: "/placeholder-stream/gf-column" },
    { id: "cam-3", name: "Camera 3", location: "Site overview", status: "live", activeViewers: 0, streamUrl: "/placeholder-stream/site-overview" },
    { id: "cam-4", name: "Camera 4", location: "Material yard", status: "live", activeViewers: 0, streamUrl: "/placeholder-stream/material-yard" },
  ],
  logs: [
    { id: "log-1", time: "6:02 PM", description: "Engineer Suresh Rao submitted daily report", badge: "Report", colorKey: "success" },
    { id: "log-4", time: "11:30 AM", description: "River sand delivery: 30 cft", badge: "Delivery", colorKey: "warning" },
  ],
  stats: { activeCameras: 4, workersToday: 14 },
};

describe("toCameras", () => {
  it("reads every seeded camera", () => {
    const cams = toCameras(PAYLOAD);
    expect(cams).toHaveLength(4);
    expect(cams[0]).toEqual({
      id: "cam-1",
      name: "Camera 1",
      location: "Front elevation",
      status: "live",
      activeViewers: 2,
    });
  });

  it("keeps a zero viewer count distinct from an absent one", () => {
    // Number.isFinite(0) is true — a naive truthiness check would drop this.
    expect(toCameras(PAYLOAD)[2].activeViewers).toBe(0);
    expect(toCameras({ cameras: [{ id: "c", name: "C" }] })[0].activeViewers).toBeUndefined();
  });

  it("accepts snake_case and a { data } envelope", () => {
    const raw = { data: { cameras: [{ id: "c", name: "Camera 9", location: "Roof", active_viewers: 7 }] } };
    expect(toCameras(raw)[0].activeViewers).toBe(7);
  });

  it("fails closed on malformed payloads", () => {
    for (const bad of [null, undefined, "nope", 42, {}, { cameras: "x" }, { cameras: [{ name: "no id" }] }]) {
      expect(toCameras(bad)).toEqual([]);
    }
  });
});

describe("toLogs", () => {
  it("reads the activity log", () => {
    const logs = toLogs(PAYLOAD);
    expect(logs).toHaveLength(2);
    expect(logs[0]).toEqual({
      id: "log-1",
      time: "6:02 PM",
      description: "Engineer Suresh Rao submitted daily report",
      badge: "Report",
      colorKey: "success",
    });
  });

  it("accepts the snake_case time_label the repository row uses", () => {
    expect(toLogs({ logs: [{ id: "l", time_label: "9:00 AM", description: "d" }] })[0].time).toBe("9:00 AM");
  });

  it("drops rows with no text to show", () => {
    expect(toLogs({ logs: [{ id: "x" }] })).toEqual([]);
    expect(toLogs({})).toEqual([]);
  });
});

describe("camera presentation", () => {
  it("titles a camera by location, since the name is generic", () => {
    const [first] = toCameras(PAYLOAD);
    expect(first.name).toBe("Camera 1");         // says nothing about the view
    expect(cameraTitle(first)).toBe("Front elevation");
  });

  it("falls back to the name when a row carries no location", () => {
    expect(cameraTitle({ id: "c", name: "Camera 9" })).toBe("Camera 9");
  });

  it("gives every seeded camera its own still", () => {
    const stills = toCameras(PAYLOAD).map(stillFor);
    expect(new Set(stills).size).toBe(4);
    expect(stills[0]).toBe("/customer/cam-front-elevation.webp");
  });

  it("still assigns a distinct frame to unmapped locations", () => {
    const unmapped = [
      { id: "a", name: "A", location: "Roof deck" },
      { id: "b", name: "B", location: "Basement" },
    ];
    expect(new Set(unmapped.map(stillFor)).size).toBe(2);
  });

  it("reads live status case-insensitively", () => {
    expect(isLive({ id: "a", name: "A", status: "LIVE" })).toBe(true);
    expect(isLive({ id: "a", name: "A", status: "offline" })).toBe(false);
    expect(isLive({ id: "a", name: "A" })).toBe(false);
  });
});

describe("the deployed API's actual response", () => {
  it("reads daysOnSite from the root, where the deployed API puts it", () => {
    expect(toStats(DEPLOYED_EMPTY).daysOnSite).toBe(85);
  });

  it("treats an empty cameras array as 'none provisioned', not an error", () => {
    expect(toCameras(DEPLOYED_EMPTY)).toEqual([]);
  });

  it("reads activityLogs - the deployed key - as well as logs", () => {
    const row = { id: "l1", time: "9:00 AM", description: "Site opened" };
    expect(toLogs({ activityLogs: [row] })).toHaveLength(1);
    expect(toLogs({ logs: [row] })).toHaveLength(1);          // local repository
    expect(toLogs({ activity_logs: [row] })).toHaveLength(1); // snake_case
  });

  it("still reads workDaysDone when nested under stats (local shape)", () => {
    expect(toStats({ stats: { workDaysDone: 42, activeCameras: 3 } })).toEqual({
      daysOnSite: 42,
      activeCameras: 3,
    });
  });

  it("reports absent figures as null, so the tab shows nothing rather than 0", () => {
    expect(toStats({})).toEqual({ daysOnSite: null, activeCameras: null });
    expect(toStats(null)).toEqual({ daysOnSite: null, activeCameras: null });
  });

  it("keeps a real zero distinct from absent", () => {
    expect(toStats({ daysOnSite: 0 }).daysOnSite).toBe(0);
  });
});

describe("today's site log figures", () => {
  it("reads them, keeping unreported (null) distinct from zero", () => {
    expect(toToday({ workersToday: 14, photosToday: 0 })).toEqual({ workersToday: 14, photosToday: 0 });
    expect(toToday({ workersToday: null })).toEqual({ workersToday: null, photosToday: null });
  });
});

describe("deployed-API shape tolerance", () => {
  // The deployed backend is a different service from the local seed and
  // publishes no response schema, so these pin the readers against shapes it
  // could plausibly return. Each must degrade to something renderable rather
  // than throwing.

  it("coerces numeric ids and numeric-string viewer counts", () => {
    const [c] = toCameras({ data: { cameras: [{ id: 1, name: "Cam", location: "Roof", activeViewers: "3" }] } });
    expect(c.id).toBe("1");
    expect(c.activeViewers).toBe(3);
  });

  it("gives a camera with no location both a title and a still", () => {
    const [c] = toCameras({ cameras: [{ id: "x", name: "Camera 7" }] });
    expect(cameraTitle(c)).toBe("Camera 7");
    expect(stillFor(c, 0)).toMatch(/^\/customer\/cam-/);
  });

  it("ignores extra fields the deployed API may add", () => {
    const [c] = toCameras({ cameras: [{ id: "x", name: "C", location: "Roof", rtspUrl: "u", vendor: "hik" }] });
    expect(c).toEqual({ id: "x", name: "C", location: "Roof", status: undefined, activeViewers: undefined });
  });

  it("does not crash when cameras/logs arrive as objects, not arrays", () => {
    expect(toCameras({ cameras: { "0": { id: "a" } } })).toEqual([]);
    expect(toLogs({ logs: { "0": { id: "a", description: "d" } } })).toEqual([]);
  });

  it("drops null entries inside the arrays", () => {
    expect(toCameras({ cameras: [null, { id: "a", name: "A" }, undefined] })).toHaveLength(1);
    expect(toLogs({ logs: [null, { id: "l", description: "d" }] })).toHaveLength(1);
  });
});

describe("summary cards against the deployed response", () => {
  // What the three cards show for {"daysOnSite":85,"cameras":[],"activityLogs":[]}
  const cardValues = (raw: unknown) => {
    const stats = toStats(raw);
    const cams = toCameras(raw);
    const logs = toLogs(raw);
    const live = cams.filter(isLive).length;
    return {
      daysOnSite: stats.daysOnSite === null ? "-" : String(stats.daysOnSite),
      cameras: cams.length === 0 ? "-" : `${live}/${cams.length}`,
      activityLogs: logs.length === 0 ? "-" : String(logs.length),
    };
  };

  it("shows the real figure and dashes the two empty collections", () => {
    expect(cardValues(DEPLOYED_EMPTY)).toEqual({
      daysOnSite: "85",
      cameras: "-",
      activityLogs: "-",
    });
  });

  it("fills all three once the backend has cameras and logs", () => {
    expect(cardValues(PAYLOAD)).toEqual({
      daysOnSite: "-",      // this fixture nests nothing at the root or stats
      cameras: "4/4",
      activityLogs: "2",
    });
  });

  it("dashes every card when the response is empty or malformed", () => {
    for (const bad of [{}, null, "nope"]) {
      expect(cardValues(bad)).toEqual({ daysOnSite: "-", cameras: "-", activityLogs: "-" });
    }
  });
});

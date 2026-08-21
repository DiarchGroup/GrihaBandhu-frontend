import { describe, it, expect } from "vitest";
import {
  DEFAULT_PROJECT_STATUS, PROJECT_STATUSES, isProjectStatus, toProjectStatus,
} from "./project-status";

describe("PROJECT_STATUSES", () => {
  // The backend rejects anything outside this set with a 400, so the list and
  // its exact casing are part of the contract.
  it("is exactly the backend's enum", () => {
    expect([...PROJECT_STATUSES]).toEqual([
      "On Track", "In Progress", "Delayed", "Completed", "On Hold",
    ]);
  });

  it("defaults to the backend's own create default", () => {
    expect(DEFAULT_PROJECT_STATUS).toBe("In Progress");
    expect(PROJECT_STATUSES).toContain(DEFAULT_PROJECT_STATUS);
  });
});

describe("toProjectStatus", () => {
  it("passes canonical values through unchanged", () => {
    for (const s of PROJECT_STATUSES) expect(toProjectStatus(s)).toBe(s);
  });

  // Normalising the casing is the point: a lowercase value would 400.
  it("normalises casing to what the DTO expects", () => {
    expect(toProjectStatus("in progress")).toBe("In Progress");
    expect(toProjectStatus("ON HOLD")).toBe("On Hold");
    expect(toProjectStatus("  delayed  ")).toBe("Delayed");
  });

  it("returns null for anything outside the enum", () => {
    expect(toProjectStatus("Active")).toBeNull();
    expect(toProjectStatus("in-progress")).toBeNull();
    expect(toProjectStatus("")).toBeNull();
    expect(toProjectStatus(undefined)).toBeNull();
    expect(toProjectStatus(null)).toBeNull();
    expect(toProjectStatus(3)).toBeNull();
  });
});

describe("isProjectStatus", () => {
  it("accepts enum members and rejects others", () => {
    expect(isProjectStatus("Completed")).toBe(true);
    expect(isProjectStatus("completed")).toBe(true);
    expect(isProjectStatus("Archived")).toBe(false);
  });
});

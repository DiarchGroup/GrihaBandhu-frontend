import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  derivedDays, formatScheduleDate, hasScheduleInput, toDateInputValue,
  totalDurationDays, validateSchedule,
} from "./schedule";

describe("validateSchedule", () => {
  it("accepts a fully blank schedule as valid-but-unset", () => {
    const r = validateSchedule({ startDate: "", endDate: "" });
    expect(r).toEqual({ ok: true, hasSchedule: false });
  });

  it("treats whitespace as blank", () => {
    expect(validateSchedule({ startDate: "  ", endDate: " " })).toEqual({ ok: true, hasSchedule: false });
  });

  // Mirrors the backend's "must be provided together" 400.
  it("rejects a start date without an end date", () => {
    const r = validateSchedule({ startDate: "2026-01-15", endDate: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe("endDate");
  });

  it("rejects an end date without a start date", () => {
    const r = validateSchedule({ startDate: "", endDate: "2026-01-15" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe("startDate");
  });

  // Mirrors "endDate must be on or after startDate".
  it("rejects an end date before the start date", () => {
    const r = validateSchedule({ startDate: "2026-06-01", endDate: "2026-05-31" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe("endDate");
  });

  it("allows an end date equal to the start date", () => {
    expect(validateSchedule({ startDate: "2026-06-01", endDate: "2026-06-01" }))
      .toEqual({ ok: true, hasSchedule: true });
  });

  it("accepts a valid range", () => {
    expect(validateSchedule({ startDate: "2026-01-15", endDate: "2026-12-31" }))
      .toEqual({ ok: true, hasSchedule: true });
  });

  it("rejects an unparseable date", () => {
    const r = validateSchedule({ startDate: "not-a-date", endDate: "2026-12-31" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe("startDate");
  });
});

describe("hasScheduleInput", () => {
  it("is true as soon as either date is filled", () => {
    expect(hasScheduleInput({ startDate: "2026-01-15", endDate: "" })).toBe(true);
    expect(hasScheduleInput({ startDate: "", endDate: "2026-01-15" })).toBe(true);
  });

  it("is false when both are blank", () => {
    expect(hasScheduleInput({ startDate: "", endDate: "  " })).toBe(false);
  });
});

describe("totalDurationDays", () => {
  it("counts inclusively", () => {
    expect(totalDurationDays("2026-01-01", "2026-01-01")).toBe(1);
    expect(totalDurationDays("2026-01-01", "2026-01-31")).toBe(31);
  });

  it("returns null without a valid range", () => {
    expect(totalDurationDays(undefined, "2026-01-31")).toBeNull();
    expect(totalDurationDays("2026-02-01", "2026-01-01")).toBeNull();
    expect(totalDurationDays("junk", "2026-01-31")).toBeNull();
  });

  // Day maths must not drift across a DST-style boundary or month end.
  it("spans a year boundary correctly", () => {
    expect(totalDurationDays("2025-12-31", "2026-01-01")).toBe(2);
  });
});

describe("derivedDays", () => {
  const today = new Date("2026-06-15T09:00:00");

  it("splits elapsed and remaining around today", () => {
    expect(derivedDays("2026-06-01", "2026-06-30", today)).toEqual({
      daysOnSite: 14,
      daysRemaining: 15,
    });
  });

  it("clamps a schedule that hasn't started to 0 on site", () => {
    expect(derivedDays("2026-07-01", "2026-08-01", today)?.daysOnSite).toBe(0);
  });

  it("clamps a finished schedule to 0 remaining", () => {
    expect(derivedDays("2026-01-01", "2026-02-01", today)?.daysRemaining).toBe(0);
  });

  it("returns null without a valid range", () => {
    expect(derivedDays(undefined, undefined, today)).toBeNull();
    expect(derivedDays("2026-08-01", "2026-07-01", today)).toBeNull();
  });

  // The live-computed values must move with the date, not stay pinned.
  it("changes from one day to the next", () => {
    const a = derivedDays("2026-06-01", "2026-06-30", new Date("2026-06-15T09:00:00"));
    const b = derivedDays("2026-06-01", "2026-06-30", new Date("2026-06-16T09:00:00"));
    expect(b!.daysOnSite).toBe(a!.daysOnSite + 1);
    expect(b!.daysRemaining).toBe(a!.daysRemaining - 1);
  });

  it("ignores a time component on the boundary dates", () => {
    expect(derivedDays("2026-06-01T23:59:00", "2026-06-30T00:01:00", today)).toEqual({
      daysOnSite: 14,
      daysRemaining: 15,
    });
  });
});

describe("formatScheduleDate", () => {
  it("renders a readable date", () => {
    const out = formatScheduleDate("2026-01-15");
    expect(out).toContain("Jan");
    expect(out).toContain("2026");
  });

  it("returns null when absent or unparseable", () => {
    expect(formatScheduleDate(undefined)).toBeNull();
    expect(formatScheduleDate("")).toBeNull();
    expect(formatScheduleDate("whenever")).toBeNull();
  });
});

describe("toDateInputValue", () => {
  it("normalises a full timestamp to yyyy-mm-dd", () => {
    expect(toDateInputValue("2026-01-15T13:57:51.017+05:30")).toBe("2026-01-15");
  });

  it("passes an already-normalised date through", () => {
    expect(toDateInputValue("2026-01-15")).toBe("2026-01-15");
  });

  it("zero-pads single-digit months and days", () => {
    expect(toDateInputValue("2026-03-05")).toBe("2026-03-05");
  });

  it("returns empty for absent or unparseable input", () => {
    expect(toDateInputValue(undefined)).toBe("");
    expect(toDateInputValue("nope")).toBe("");
  });
});

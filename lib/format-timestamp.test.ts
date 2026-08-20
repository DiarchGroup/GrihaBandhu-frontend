import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { formatLastUpdated, formatTimestamp, newestTimestamp } from "./format-timestamp";

// Fixed "now" so Today/Yesterday branches are deterministic.
const NOW = new Date("2026-08-19T10:00:00+05:30");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe("formatLastUpdated", () => {
  it("returns null for missing or unparseable values", () => {
    expect(formatLastUpdated(undefined)).toBeNull();
    expect(formatLastUpdated(null)).toBeNull();
    expect(formatLastUpdated("")).toBeNull();
    expect(formatLastUpdated("   ")).toBeNull();
    expect(formatLastUpdated(12345)).toBeNull();
    expect(formatLastUpdated("not a date")).toBeNull();
  });

  it("labels same-day timestamps Today", () => {
    expect(formatLastUpdated("2026-08-19T04:14:00+05:30")).toMatch(/^Today, /);
  });

  it("labels the previous day Yesterday", () => {
    expect(formatLastUpdated("2026-08-18T16:14:00+05:30")).toMatch(/^Yesterday, /);
  });

  it("falls back to an absolute date beyond yesterday", () => {
    const out = formatLastUpdated("2026-08-03T13:57:51+05:30");
    expect(out).not.toMatch(/Today|Yesterday/);
    expect(out).toContain("Aug");
    expect(out).toContain("2026");
  });

  // The bug the shared helper fixes: Postgres sends a space, not a "T".
  it("parses space-separated Postgres timestamps", () => {
    expect(formatLastUpdated("2026-08-18 16:14:51.017991+05:30")).toMatch(/^Yesterday, /);
  });
});

describe("formatTimestamp", () => {
  it("returns null when there is no value", () => {
    expect(formatTimestamp(undefined)).toBeNull();
    expect(formatTimestamp("")).toBeNull();
  });

  it("formats both ISO and Postgres shapes", () => {
    expect(formatTimestamp("2026-08-03T13:57:51.017Z")).toContain("Aug");
    expect(formatTimestamp("2026-08-03 13:57:51.017991+05:30")).toContain("Aug");
  });

  it("echoes back a string it cannot parse", () => {
    expect(formatTimestamp("sometime last week")).toBe("sometime last week");
  });
});

describe("newestTimestamp", () => {
  it("returns null when nothing is dated", () => {
    expect(newestTimestamp()).toBeNull();
    expect(newestTimestamp(undefined, null, "", "junk")).toBeNull();
  });

  it("picks the latest and preserves the original string", () => {
    const newest = "2026-08-18T16:14:00+05:30";
    expect(newestTimestamp("2026-08-01T10:00:00+05:30", newest, "2026-08-10T10:00:00+05:30")).toBe(newest);
  });

  it("compares across ISO and Postgres shapes", () => {
    const pg = "2026-08-18 16:14:00+05:30";
    expect(newestTimestamp("2026-08-01T10:00:00+05:30", pg)).toBe(pg);
  });

  it("ignores unparseable entries rather than letting them win", () => {
    const good = "2026-08-18T16:14:00+05:30";
    expect(newestTimestamp("junk", good, null)).toBe(good);
  });
});

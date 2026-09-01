// Shared timestamp formatting for backend-supplied dates.
//
// Backend timestamps arrive in two shapes: ISO ("2026-08-03T13:58:16.607Z")
// and Postgres space-separated ("2026-08-03 13:57:51.017991+05:30"). Safari
// rejects the latter, so the space is normalised to "T" before parsing.

function normalize(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (s === "") return null;
  const d = new Date(s.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}

// Whole days between `d` and today, in local time.
function dayDiff(d: Date): number {
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  return Math.round((midnight.getTime() - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
}

// Header stamp: "Today, 04:14 PM" while relative time still means something,
// an absolute date beyond that. Null when the value is missing or unparseable
// — callers drop the field rather than inventing a time.
export function formatLastUpdated(value?: unknown): string | null {
  const d = normalize(value);
  if (!d) return null;

  const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const diff = dayDiff(d);

  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Yesterday, ${time}`;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// "3 Aug 2026, 1:57 pm" — the full stamp, for detail views where the exact
// time matters. Returns the raw string when it can't be parsed.
export function formatTimestamp(value?: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const d = normalize(value);
  if (!d) return value.trim();
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// "25 Aug 2026" — date only, for table columns where the time is noise. Null
// when missing or unparseable, so callers can render a dash instead.
export function formatDate(value?: unknown): string | null {
  const d = normalize(value);
  if (!d) return null;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// Picks the newest of several candidate timestamps. Used where more than one
// field can date a record and the latest one is the honest answer.
export function newestTimestamp(...values: unknown[]): string | null {
  let best: { raw: string; ms: number } | null = null;
  for (const v of values) {
    const d = normalize(v);
    if (!d) continue;
    if (!best || d.getTime() > best.ms) best = { raw: v as string, ms: d.getTime() };
  }
  return best?.raw ?? null;
}

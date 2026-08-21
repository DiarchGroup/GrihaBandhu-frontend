// Optional project schedule (ISO dates), mirroring the backend's rules: both or
// neither, endDate >= startDate, and day counts derived from the dates when set.

export type ScheduleDraft = { startDate: string; endDate: string };

export type ScheduleValidation =
  | { ok: true; hasSchedule: boolean }
  | { ok: false; field: "startDate" | "endDate"; message: string };

// Midnight-normalised so day maths isn't skewed by a time component.
function parseDay(value: string): Date | null {
  const s = value.trim();
  if (s === "") return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d;
}

const DAY_MS = 86_400_000;

export function validateSchedule(draft: ScheduleDraft): ScheduleValidation {
  const rawStart = draft.startDate.trim();
  const rawEnd = draft.endDate.trim();

  if (rawStart === "" && rawEnd === "") return { ok: true, hasSchedule: false };

  if (rawStart === "") {
    return { ok: false, field: "startDate", message: "Add a start date — a schedule needs both dates." };
  }
  if (rawEnd === "") {
    return { ok: false, field: "endDate", message: "Add an end date — a schedule needs both dates." };
  }

  const start = parseDay(rawStart);
  const end = parseDay(rawEnd);
  if (!start) return { ok: false, field: "startDate", message: "Enter a valid date." };
  if (!end) return { ok: false, field: "endDate", message: "Enter a valid date." };

  if (end.getTime() < start.getTime()) {
    return { ok: false, field: "endDate", message: "End date must be on or after the start date." };
  }

  return { ok: true, hasSchedule: true };
}

export function hasScheduleInput(draft: ScheduleDraft): boolean {
  return draft.startDate.trim() !== "" || draft.endDate.trim() !== "";
}

export function totalDurationDays(startDate?: string, endDate?: string): number | null {
  const start = startDate ? parseDay(startDate) : null;
  const end = endDate ? parseDay(endDate) : null;
  if (!start || !end || end.getTime() < start.getTime()) return null;
  return Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

export function derivedDays(
  startDate?: string,
  endDate?: string,
  today: Date = new Date()
): { daysOnSite: number; daysRemaining: number } | null {
  const start = startDate ? parseDay(startDate) : null;
  const end = endDate ? parseDay(endDate) : null;
  if (!start || !end || end.getTime() < start.getTime()) return null;

  const now = new Date(today);
  now.setHours(0, 0, 0, 0);

  return {
    daysOnSite: Math.max(0, Math.round((now.getTime() - start.getTime()) / DAY_MS)),
    daysRemaining: Math.max(0, Math.round((end.getTime() - now.getTime()) / DAY_MS)),
  };
}


export function formatScheduleDate(value?: string | null): string | null {
  if (!value) return null;
  const d = parseDay(value);
  if (!d) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function toDateInputValue(value?: string): string {
  if (!value) return "";
  const d = parseDay(value);
  if (!d) return "";
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

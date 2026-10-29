import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";

// A row of GET /api/v1/gst-rates — the GST rate applying to an HSN/SAC code.
// Rates are append-only: POSTing a new one closes the prior entry rather than
// editing it, so a code accumulates a history and only one entry is current.
export type GstRateRow = {
  id: string;
  hsnSacCode: string;
  ratePercent: number;
  /** ISO timestamp this rate took effect, when the API reports one. */
  effectiveFrom: string | null;
  /** Set once a newer rate closes this one; null means it's the live rate. */
  effectiveTo: string | null;
};

// Null, undefined and "" all mean "not set" downstream.
function orNull(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

const rateSchema = z.object({
  id: z.string().min(1), hsnSacCode: z.string().min(1),
  ratePercent: z.number().int().min(0).max(100),
  effectiveFrom: z.string().nullable(), effectiveTo: z.string().nullable(),
});

function toRow(g: any): GstRateRow | null {
  const parsed = rateSchema.safeParse({
    id: g?.id ?? g?.gstRateId ?? g?.gst_rate_id,
    hsnSacCode: g?.hsnSacCode ?? g?.hsn_sac_code,
    ratePercent: g?.ratePercent ?? g?.rate_percent ?? g?.rate,
    effectiveFrom: orNull(g?.effectiveFrom ?? g?.effective_from ?? g?.createdAt ?? g?.created_at),
    effectiveTo: orNull(g?.effectiveTo ?? g?.effective_to),
  });
  return parsed.success ? parsed.data : null;
}

// Accepts a bare array, { gstRates }, { items } or a { data } wrapper — the
// shape isn't guaranteed across endpoints.
function toRows(raw: unknown): GstRateRow[] {
  const root = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root)
    ? root
    : root.gstRates ?? root.gst_rates ?? root.rates ?? root.items;
  if (!Array.isArray(list)) throw new Error("The server returned an invalid GST rate list.");
  const rows = list.map(toRow);
  if (rows.some(row => !row)) throw new Error("The server returned an incomplete GST rate. Refresh before recording a change.");
  return rows as GstRateRow[];
}

async function failure(res: Response, fallback: string): Promise<Error> {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? body?.error ?? `${fallback} (${res.status})`);
}

// GET /api/v1/gst-rates — optionally narrowed to one HSN/SAC code.
export async function fetchGstRates(hsnSacCode = ""): Promise<GstRateRow[]> {
  const query = hsnSacCode.trim()
    ? `?hsnSacCode=${encodeURIComponent(hsnSacCode.trim())}`
    : "";
  const res = await fetchWithSessionRetry(`/api/v1/gst-rates${query}`, {
    method: "GET",
    credentials: "include",
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw await failure(res, "Couldn't load GST rates");
  return toRows(await res.json().catch(() => null));
}

// GET /api/v1/gst-rates/{id} — a single rate, for the detail panel.
export async function fetchGstRate(id: string): Promise<GstRateRow> {
  const res = await fetchWithSessionRetry(
    `/api/v1/gst-rates/${encodeURIComponent(id)}`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't load this GST rate");
  const body = await res.json().catch(() => null);
  const row = toRow((body as any)?.data ?? body);
  if (!row) throw new Error("That GST rate couldn't be found.");
  return row;
}

// CreateGstRateDto:
//   hsnSacCode     string, required
//   ratePercent    number, required
export type GstRatePayload = {
  hsnSacCode: string;
  ratePercent: number;
};

// A date input gives "2026-08-13"; the API works in ISO timestamps, and the
// rows come back at UTC midnight, so that's what's sent back.
export function toIsoDate(value: string): string {
  return `${value}T00:00:00.000Z`;
}

// The inverse, for seeding a date input from an ISO timestamp.
export function toDateInput(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "";
}

// POST /api/v1/gst-rates — platform admin only. Closes the prior entry for this
// code rather than updating it, so this is the only way to change a rate.
export async function createGstRate(payload: GstRatePayload): Promise<GstRateRow | null> {
  const res = await fetchWithSessionRetry("/api/v1/gst-rates", {
    method: "POST",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ hsnSacCode: payload.hsnSacCode, ratePercent: payload.ratePercent }),
  });
  if (!res.ok) throw await failure(res, "Couldn't record this GST rate");
  const body = await res.json().catch(() => null);
  const row = toRow((body as any)?.data ?? body);
  if (!row || row.hsnSacCode !== payload.hsnSacCode || row.ratePercent !== payload.ratePercent) {
    throw new Error("The rate save wasn't confirmed. Refresh rates to check its status before retrying.");
  }
  return row;
}

// In force unless its end date has already passed. A future effectiveTo is a
// scheduled expiry, not a supersession — treating any end date as "closed"
// would mark every rate with a planned end as historical.
export function isCurrent(row: GstRateRow, now = new Date()): boolean {
  if (!row.effectiveTo) return true;
  const end = new Date(row.effectiveTo);
  return Number.isNaN(end.getTime()) || end > now;
}

export type GstRollup = {
  total: number;
  codes: number;
  current: number;
  avgRatePercent: number;
};

export function rollup(rows: GstRateRow[]): GstRollup {
  // Wrapped, not point-free: isCurrent takes an optional `now`, which filter
  // would fill with the array index.
  const live = rows.filter((r) => isCurrent(r));
  // Averaged over current rates only — superseded ones would skew it toward
  // history rather than what's actually charged today.
  const rates = live.map((r) => r.ratePercent);
  return {
    total: rows.length,
    codes: new Set(rows.map((r) => r.hsnSacCode)).size,
    current: live.length,
    avgRatePercent: rates.length
      ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10
      : 0,
  };
}

// "18" -> "18%", "18.5" -> "18.5%" — trailing zeros dropped.
export function ratePercentLabel(rate: number): string {
  return `${Number(rate.toFixed(2))}%`;
}

// "2026-08-13T07:28:38.032Z" -> "13 Aug 2026". Invalid dates fall back to the
// raw string rather than rendering "Invalid Date".
export function dateLabel(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

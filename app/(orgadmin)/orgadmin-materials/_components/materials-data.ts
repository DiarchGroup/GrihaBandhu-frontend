import { fetchWithSessionRetry } from "@/lib/projects";


// The itemType enum, exactly as CreateMaterialDto / UpdateMaterialDto declare it.
// Sent uppercase — the API validates against these four values.
export const ITEM_TYPES = ["MATERIAL", "LABOR", "EQUIPMENT", "PACKAGE"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

// Anything outside the enum is treated as unset rather than passed through, so a
// stale or renamed value can't reach a form that only offers the four.
function toItemType(v: unknown): ItemType | null {
  if (typeof v !== "string") return null;
  const up = v.trim().toUpperCase();
  return (ITEM_TYPES as readonly string[]).includes(up) ? (up as ItemType) : null;
}

// A row of GET /api/v1/materials — the material catalogue (name, category,
// unit, rate), not a per-project ledger.
export type MaterialRow = {
  id: string;
  name: string;
  category: string;
  unit: string;
  rateInr: number;
  selected: boolean;
  description: string | null;
  /** CreateMaterialDto's itemType enum. Null until the backend sets one. */
  itemType: ItemType | null;
  /** GST HSN (goods) / SAC (services) code. Null until the backend sets one. */
  hsnSacCode: string | null;
  /** The supplier's id, not its name — resolve against the suppliers list. */
  supplierId: string | null;
};

// The API sends `selected` as 0/1, not a boolean — and `Boolean("0")` is true,
// so a stringified flag has to be compared, not coerced.
function toBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "1" || s === "true" || s === "yes";
  }
  return false;
}

// Null, undefined and "" all mean "not set" downstream.
function orNull(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function toRow(m: any): MaterialRow | null {
  const id = m?.id ?? m?.materialId ?? m?.material_id;
  if (!id) return null;
  const rate = m?.rateInr ?? m?.rate_inr ?? m?.rate;
  return {
    id: String(id),
    name: String(m?.name ?? id),
    category: String(m?.category ?? "-"),
    unit: String(m?.unit ?? "-"),
    rateInr: Number.isFinite(Number(rate)) ? Number(rate) : 0,
    selected: toBool(m?.selected),
    itemType: toItemType(m?.itemType ?? m?.item_type),
    description: orNull(m?.description),
    hsnSacCode: orNull(m?.hsnSacCode ?? m?.hsn_sac_code),
    supplierId: orNull(m?.supplierId ?? m?.supplier_id),
  };
}

function toRows(raw: unknown): MaterialRow[] {
  const root = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root) ? root : root.materials ?? root.items ?? [];
  if (!Array.isArray(list)) return [];

  return list
    .map(toRow)
    .filter((m): m is MaterialRow => m !== null);
}

async function failure(res: Response, fallback: string): Promise<Error> {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? body?.error ?? `${fallback} (${res.status})`);
}

// GET /api/v1/materials — the backend catalogue. `category` is passed through
// only when it narrows the list; "all" omits it so the API returns everything.
export async function fetchMaterials(category = "all"): Promise<MaterialRow[]> {
  const query =
    category && category !== "all" ? `?category=${encodeURIComponent(category)}` : "";
  const res = await fetchWithSessionRetry(`/api/v1/materials${query}`, {
    method: "GET",
    credentials: "include",
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw await failure(res, "Couldn't load materials");
  return toRows(await res.json().catch(() => null));
}

// GET /api/v1/materials/{materialId} — a single material, for the detail panel.
export async function fetchMaterial(materialId: string): Promise<MaterialRow> {
  const res = await fetchWithSessionRetry(
    `/api/v1/materials/${encodeURIComponent(materialId)}`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't load this material");
  const body = await res.json().catch(() => null);
  // Unwraps { data: {...} } as well as a bare object.
  const row = toRow((body as any)?.data ?? body);
  if (!row) throw new Error("That material couldn't be found.");
  return row;
}

// CreateMaterialDto / UpdateMaterialDto. Note the asymmetry: the API takes
// camelCase `rateInr` but returns `rate_inr`, and `selected` is a 0/1 number in
// both directions — never a boolean.
//   name/category/unit  string, minLength 1
//   rateInr             number, minimum 0 (decimals allowed, no maximum)
//   selected            number, 0 or 1
//   description         string, optional, no minimum
//   itemType            enum, optional — MATERIAL | LABOR | EQUIPMENT | PACKAGE
// hsnSacCode/supplierId aren't in openapi.json, but the read endpoints return
// them — sent as null to clear, since omitting a key can't distinguish "unchanged".
export type MaterialPayload = {
  name: string;
  category: string;
  unit: string;
  rateInr: number;
  selected: 0 | 1;
  description?: string;
  itemType?: ItemType | null;
  hsnSacCode?: string | null;
  supplierId?: string | null;
};

// Only the fields that actually changed, so PATCH stays a partial update rather
// than a blind full-object write. Comparing against the row the form was seeded
// from means an untouched field is never sent — so a concurrent edit by someone
// else isn't silently reverted.
export function diffMaterial(
  before: MaterialRow,
  next: MaterialPayload,
): Partial<MaterialPayload> {
  const patch: Partial<MaterialPayload> = {};
  if (next.name !== before.name) patch.name = next.name;
  if (next.category !== before.category) patch.category = next.category;
  if (next.unit !== before.unit) patch.unit = next.unit;
  if (next.rateInr !== before.rateInr) patch.rateInr = next.rateInr;
  if (next.selected !== (before.selected ? 1 : 0)) patch.selected = next.selected;
  // `undefined` (blank field) and null (no description) are the same absence.
  if ((next.description ?? "") !== (before.description ?? "")) {
    patch.description = next.description ?? "";
  }
  // Same nullable treatment as the two below: "" isn't a valid item type.
  if ((next.itemType ?? null) !== before.itemType) {
    patch.itemType = next.itemType ?? null;
  }
  // Cleared to null rather than "" — these are a nullable code and a foreign key,
  // so an empty string would be a bad value, not an absent one.
  if ((next.hsnSacCode ?? null) !== before.hsnSacCode) {
    patch.hsnSacCode = next.hsnSacCode ?? null;
  }
  if ((next.supplierId ?? null) !== before.supplierId) {
    patch.supplierId = next.supplierId ?? null;
  }
  return patch;
}

// POST /api/v1/materials — Organization Admin only.
export async function createMaterial(payload: MaterialPayload): Promise<MaterialRow> {
  const res = await fetchWithSessionRetry("/api/v1/materials", {
    method: "POST",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await failure(res, "Couldn't create this material");
  const body = await res.json().catch(() => null);
  const row = toRow((body as any)?.data ?? body);
  if (!row) throw new Error("The material was created but couldn't be read back.");
  return row;
}

// PATCH /api/v1/materials/{materialId} — Organization Admin only. Partial by
// design, so only the changed keys are sent.
export async function updateMaterial(
  materialId: string,
  patch: Partial<MaterialPayload>,
): Promise<MaterialRow | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/materials/${encodeURIComponent(materialId)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(patch),
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't update this material");
  const body = await res.json().catch(() => null);
  // A 204 or an echo-less response is still a success — null just means there's
  // nothing to merge, and the caller refetches the list.
  return toRow((body as any)?.data ?? body);
}

// DELETE /api/v1/materials/{materialId} — Organization Admin only.
export async function deleteMaterial(materialId: string): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/materials/${encodeURIComponent(materialId)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: { accept: "application/json" },
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't delete this material");
}

export type MaterialsRollup = {
  total: number;
  categories: number;
  selected: number;
  suppliers: number;
  avgRateInr: number;
};

export function rollup(rows: MaterialRow[]): MaterialsRollup {
  const rates = rows.map((r) => r.rateInr).filter((r) => r > 0);
  const supplierIds = new Set(rows.map((r) => r.supplierId).filter(Boolean));
  return {
    total: rows.length,
    categories: new Set(rows.map((r) => r.category).filter((c) => Boolean(c) && c !== "-")).size,
    selected: rows.filter((r) => r.selected).length,
    suppliers: supplierIds.size,
    avgRateInr: rates.length
      ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length)
      : 0,
  };
}

// The unit most materials in a category use, so picking a category can prefill
// it. Derived from the catalogue rather than hardcoded — a category isn't a
// strict determinant (aggregate covers both cft and piece), so this is the
// modal value, and ties break toward the first seen.
export function unitByCategory(rows: MaterialRow[]): Record<string, string> {
  const tally = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (!r.category || r.category === "-" || !r.unit || r.unit === "-") continue;
    const key = r.category.toLowerCase();
    const units = tally.get(key) ?? new Map<string, number>();
    units.set(r.unit, (units.get(r.unit) ?? 0) + 1);
    tally.set(key, units);
  }

  const out: Record<string, string> = {};
  for (const [category, units] of tally) {
    let best = "";
    let bestCount = 0;
    for (const [unit, count] of units) {
      if (count > bestCount) { best = unit; bestCount = count; }
    }
    if (best) out[category] = best;
  }
  return out;
}

// Title Case a category slug for display: "structural_steel" -> "Structural Steel".
export function categoryLabel(category: string): string {
  return category
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

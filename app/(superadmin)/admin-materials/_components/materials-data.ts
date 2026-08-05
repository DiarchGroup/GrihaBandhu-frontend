// A row of GET /api/materials — the material catalogue (name, category, unit,
// rate), not a per-project ledger.
export type MaterialRow = {
  id: string;
  name: string;
  category: string;
  unit: string;
  rateInr: number;
  selected: boolean;
  description: string | null;
};

function toRows(raw: unknown): MaterialRow[] {
  const root = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root) ? root : root.materials ?? root.items ?? [];
  if (!Array.isArray(list)) return [];

  return list
    .map((m: any): MaterialRow | null => {
      const id = m?.id ?? m?.materialId ?? m?.material_id;
      if (!id) return null;
      const rate = m?.rateInr ?? m?.rate_inr ?? m?.rate;
      return {
        id: String(id),
        name: String(m?.name ?? id),
        category: String(m?.category ?? "—"),
        unit: String(m?.unit ?? "—"),
        rateInr: Number.isFinite(Number(rate)) ? Number(rate) : 0,
        selected: Boolean(m?.selected),
        description: m?.description ?? null,
      };
    })
    .filter((m): m is MaterialRow => m !== null);
}

// GET /api/materials — server route backed by the materials table. `category`
// filters server-side; "all" returns everything.
export async function fetchMaterials(category = "all"): Promise<MaterialRow[]> {
  const res = await fetch(`/api/materials?category=${encodeURIComponent(category)}`, {
    method: "GET",
    credentials: "include",
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `Couldn't load materials (${res.status})`);
  }
  return toRows(await res.json().catch(() => null));
}

export type MaterialsRollup = {
  total: number;
  categories: number;
  selected: number;
  avgRateInr: number;
};

export function rollup(rows: MaterialRow[]): MaterialsRollup {
  const rates = rows.map((r) => r.rateInr).filter((r) => r > 0);
  return {
    total: rows.length,
    categories: new Set(rows.map((r) => r.category)).size,
    selected: rows.filter((r) => r.selected).length,
    avgRateInr: rates.length
      ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length)
      : 0,
  };
}

// Title Case a category slug for display: "structural_steel" -> "Structural Steel".
export function categoryLabel(category: string): string {
  return category
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

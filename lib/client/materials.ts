import { fetchWithSessionRetry } from "@/lib/projects";

// The material catalogue, read via GET /api/v1/materials and
// /api/v1/materials/{id}. Both are read-only and open to every authenticated
// role, so customer-facing screens use them directly — unlike the write
// endpoints, which are platform-admin only.
export type Material = {
  id: string;
  name: string;
  category: string;
  unit: string;
  rateInr: number;
  description: string | null;
  /** GST HSN (goods) / SAC (services) code. Null until the backend sets one. */
  hsnSacCode: string | null;
  /** The supplier's id, not its name — resolve against GET /api/v1/suppliers. */
  supplierId: string | null;
};

// Null, undefined and "" all mean "not set" downstream.
function orNull(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function toMaterial(m: any): Material | null {
  const id = m?.id ?? m?.materialId ?? m?.material_id;
  if (!id) return null;
  const rate = m?.rateInr ?? m?.rate_inr ?? m?.rate;
  return {
    id: String(id),
    name: String(m?.name ?? id),
    category: String(m?.category ?? "—"),
    unit: String(m?.unit ?? "—"),
    rateInr: Number.isFinite(Number(rate)) ? Number(rate) : 0,
    description: orNull(m?.description),
    hsnSacCode: orNull(m?.hsnSacCode ?? m?.hsn_sac_code),
    supplierId: orNull(m?.supplierId ?? m?.supplier_id),
  };
}

// Accepts a bare array, { materials }, { items } or a { data } wrapper — the
// shape isn't guaranteed across endpoints.
function toMaterials(raw: unknown): Material[] {
  const root = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root) ? root : root.materials ?? root.items ?? [];
  if (!Array.isArray(list)) return [];
  return list.map(toMaterial).filter((m): m is Material => m !== null);
}

async function failure(res: Response, fallback: string): Promise<Error> {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? body?.error ?? `${fallback} (${res.status})`);
}

// `category` is sent only when it narrows the list; "all" omits it so the API
// returns the whole catalogue.
export async function fetchMaterials(category = "all"): Promise<Material[]> {
  const query =
    category && category !== "all" ? `?category=${encodeURIComponent(category)}` : "";
  const res = await fetchWithSessionRetry(`/api/v1/materials${query}`, {
    method: "GET",
    credentials: "include",
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw await failure(res, "Couldn't load materials");
  return toMaterials(await res.json().catch(() => null));
}

export async function fetchMaterial(materialId: string): Promise<Material> {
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
  const material = toMaterial((body as any)?.data ?? body);
  if (!material) throw new Error("That material couldn't be found.");
  return material;
}

// "wall_finish" -> "Wall Finish", for display.
export function categoryLabel(category: string): string {
  return category
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

import { fetchWithSessionRetry } from "@/lib/projects";

// A row of GET /api/v1/suppliers — the caller's organization's suppliers.
// `contactInfo` is a single free-text field: the API returns it as a plain
// string, so it's kept whole rather than split into phone/email/address.
export type SupplierRow = {
  id: string;
  name: string;
  contactInfo: string | null;
};

// Legacy rows may still hold the object form contactInfo once had. Its values
// are joined into one line so old records stay readable in a text field.
function toContactString(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "string") return raw.trim() || null;
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  if (typeof raw !== "object" || Array.isArray(raw)) return null;

  const parts = Object.entries(raw as Record<string, unknown>)
    .filter(([, v]) => v != null && v !== "" && typeof v !== "object")
    .map(([k, v]) => `${k.replace(/[_-]+/g, " ")}: ${v}`);
  return parts.length ? parts.join("\n") : null;
}

function toRow(s: any): SupplierRow | null {
  const id = s?.id ?? s?.supplierId ?? s?.supplier_id;
  if (!id) return null;
  return {
    id: String(id),
    name: String(s?.name ?? id),
    contactInfo: toContactString(s?.contactInfo ?? s?.contact_info),
  };
}

function toRows(raw: unknown): SupplierRow[] {
  const root = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root) ? root : root.suppliers ?? root.items ?? [];
  if (!Array.isArray(list)) return [];
  return list.map(toRow).filter((s): s is SupplierRow => s !== null);
}

async function failure(res: Response, fallback: string): Promise<Error> {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? body?.error ?? `${fallback} (${res.status})`);
}

// GET /api/v1/suppliers — scoped to the caller's organization by the backend.
export async function fetchSuppliers(): Promise<SupplierRow[]> {
  const res = await fetchWithSessionRetry("/api/v1/suppliers", {
    method: "GET",
    credentials: "include",
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw await failure(res, "Couldn't load suppliers");
  return toRows(await res.json().catch(() => null));
}

// GET /api/v1/suppliers/{supplierId} — a single supplier, for the detail panel.
export async function fetchSupplier(supplierId: string): Promise<SupplierRow> {
  const res = await fetchWithSessionRetry(
    `/api/v1/suppliers/${encodeURIComponent(supplierId)}`,
    {
      method: "GET",
      credentials: "include",
      headers: { accept: "application/json" },
      cache: "no-store",
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't load this supplier");
  const body = await res.json().catch(() => null);
  const row = toRow((body as any)?.data ?? body);
  if (!row) throw new Error("That supplier couldn't be found.");
  return row;
}

// CreateSupplierDto / UpdateSupplierDto:
//   name         string, required on create
//   contactInfo  string, optional — free text, not a structured object
export type SupplierPayload = {
  name: string;
  contactInfo?: string;
};

// Only what changed, so PATCH stays partial.
export function diffSupplier(
  before: SupplierRow,
  next: SupplierPayload,
): Partial<SupplierPayload> {
  const patch: Partial<SupplierPayload> = {};
  if (next.name !== before.name) patch.name = next.name;
  // "" is how the field gets cleared, so absence and empty are the same here.
  if ((next.contactInfo ?? "") !== (before.contactInfo ?? "")) {
    patch.contactInfo = next.contactInfo ?? "";
  }
  return patch;
}

// POST /api/v1/suppliers — Organization Admin only.
export async function createSupplier(payload: SupplierPayload): Promise<SupplierRow> {
  const res = await fetchWithSessionRetry("/api/v1/suppliers", {
    method: "POST",
    credentials: "include",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await failure(res, "Couldn't create this supplier");
  const body = await res.json().catch(() => null);
  const row = toRow((body as any)?.data ?? body);
  if (!row) throw new Error("The supplier was created but couldn't be read back.");
  return row;
}

// PATCH /api/v1/suppliers/{supplierId} — Organization Admin only.
export async function updateSupplier(
  supplierId: string,
  patch: Partial<SupplierPayload>,
): Promise<SupplierRow | null> {
  const res = await fetchWithSessionRetry(
    `/api/v1/suppliers/${encodeURIComponent(supplierId)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(patch),
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't update this supplier");
  const body = await res.json().catch(() => null);
  // A 204 or echo-less response is still a success; the caller refetches.
  return toRow((body as any)?.data ?? body);
}

// DELETE /api/v1/suppliers/{supplierId} — Organization Admin only.
export async function deleteSupplier(supplierId: string): Promise<void> {
  const res = await fetchWithSessionRetry(
    `/api/v1/suppliers/${encodeURIComponent(supplierId)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: { accept: "application/json" },
    },
  );
  if (!res.ok) throw await failure(res, "Couldn't delete this supplier");
}

export type SuppliersRollup = {
  total: number;
  withContact: number;
  withPhone: number;
  withEmail: number;
};

// contactInfo is free text, so phone/email are sniffed out of it rather than
// read from their own fields: a run of 6+ digits, and an @ inside a word.
const PHONE_RE = /(?:\d[\s-]?){6,}/;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export function rollup(rows: SupplierRow[]): SuppliersRollup {
  const contacts = rows.map((r) => r.contactInfo ?? "");
  return {
    total: rows.length,
    withContact: contacts.filter((c) => c.trim()).length,
    withPhone: contacts.filter((c) => PHONE_RE.test(c)).length,
    withEmail: contacts.filter((c) => EMAIL_RE.test(c)).length,
  };
}

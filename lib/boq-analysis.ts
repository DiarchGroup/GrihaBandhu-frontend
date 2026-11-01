import type { BoqLine } from "./projects";

export type MaterialSummary = {
  key: string;
  material: string;
  unit: string;
  lines: number;
  quantity: number;
  effectiveQuantity: number;
  taxableInr: number;
};

// Never add unlike units or different catalog materials just because their
// display labels match. Amounts use the server's calculated taxable snapshot.
export function summarizeBoqMaterials(lines: BoqLine[]): MaterialSummary[] {
  const groups = new Map<string, MaterialSummary>();
  for (const line of lines) {
    const key = JSON.stringify([line.materialId ?? line.material, line.unit]);
    const summary = groups.get(key) ?? {
      key,
      material: line.material,
      unit: line.unit,
      lines: 0,
      quantity: 0,
      effectiveQuantity: 0,
      taxableInr: 0,
    };
    summary.lines += 1;
    summary.quantity += line.quantity;
    summary.effectiveQuantity += line.effectiveQuantity;
    summary.taxableInr += line.taxableInr ?? line.totalInr;
    groups.set(key, summary);
  }
  return [...groups.values()];
}

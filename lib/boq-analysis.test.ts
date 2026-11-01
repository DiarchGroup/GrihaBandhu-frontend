import { describe, expect, it } from "vitest";
import { summarizeBoqMaterials } from "./boq-analysis";
import type { BoqLine } from "./projects";

const line = (overrides: Partial<BoqLine> = {}): BoqLine => ({
  material: "Concrete",
  materialId: "m1",
  unit: "m³",
  quantity: 10,
  effectiveQuantity: 11,
  category: "Structure",
  type: "Material",
  unitRateInr: 100,
  baseInr: 1100,
  marginInr: 100,
  discountInr: 50,
  taxableInr: 1150,
  totalInr: 1150,
  wastagePercent: 10,
  marginPercent: 10,
  discountPercent: 5,
  ...overrides,
});

describe("BOQ material analysis", () => {
  it("combines matching material quantities while preserving calculated taxable amounts", () => {
    expect(
      summarizeBoqMaterials([line(), line({ taxableInr: 1300 })])[0],
    ).toMatchObject({
      lines: 2,
      quantity: 20,
      effectiveQuantity: 22,
      taxableInr: 2450,
    });
  });
  it("never sums unlike units or separate material identities", () => {
    expect(
      summarizeBoqMaterials([
        line(),
        line({ unit: "bag" }),
        line({ materialId: "m2" }),
      ]),
    ).toHaveLength(3);
  });
  it("preserves legitimate zeros and handles an empty BOQ", () => {
    expect(summarizeBoqMaterials([line({ taxableInr: 0 })])[0].taxableInr).toBe(
      0,
    );
    expect(summarizeBoqMaterials([])).toEqual([]);
  });
});

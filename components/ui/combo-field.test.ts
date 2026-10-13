import { describe, expect, it } from "vitest";
import { filterOptions } from "./combo-field";

// Labels as the BOQ material picker builds them: "Name — Category · unit".
const OPTIONS = [
  { value: "aggregate-20", label: "20mm Coarse Aggregate - Aggregate · cft" },
  { value: "cement-opc-53", label: "OPC 53 Grade Cement - Cement · bag" },
  { value: "steel-fe-550", label: "TMT Fe 550 Steel - Structural Steel · kg" },
];

const ids = (opts: readonly { value: string }[]) => opts.map((o) => o.value);

describe("filterOptions", () => {
  it("offers everything for an empty query", () => {
    expect(ids(filterOptions(OPTIONS, ""))).toEqual([
      "aggregate-20", "cement-opc-53", "steel-fe-550",
    ]);
    expect(ids(filterOptions(OPTIONS, "   "))).toHaveLength(3);
  });

  it("matches a material name the user would actually type", () => {
    expect(ids(filterOptions(OPTIONS, "steel"))).toEqual(["steel-fe-550"]);
    expect(ids(filterOptions(OPTIONS, "cement"))).toEqual(["cement-opc-53"]);
  });

  it("matches mid-label text, not just the start", () => {
    // "Aggregate" is the category on one row and part of the name on another.
    expect(ids(filterOptions(OPTIONS, "coarse"))).toEqual(["aggregate-20"]);
    expect(ids(filterOptions(OPTIONS, "structural"))).toEqual(["steel-fe-550"]);
  });

  it("matches on the id as well as the label", () => {
    expect(ids(filterOptions(OPTIONS, "opc-53"))).toEqual(["cement-opc-53"]);
    expect(ids(filterOptions(OPTIONS, "fe-550"))).toEqual(["steel-fe-550"]);
  });

  it("ignores case and surrounding whitespace", () => {
    expect(ids(filterOptions(OPTIONS, "  TMT  "))).toEqual(["steel-fe-550"]);
    expect(ids(filterOptions(OPTIONS, "oPc"))).toEqual(["cement-opc-53"]);
  });

  it("returns nothing when a query matches no option", () => {
    // Drives the "No matches" row rather than a silently empty list.
    expect(filterOptions(OPTIONS, "plywood")).toHaveLength(0);
  });

  it("offers the full list while a strict field displays its selection", () => {
    // searching=false: the shown label must not filter the list to itself.
    const shown = "OPC 53 Grade Cement - Cement · bag";
    expect(filterOptions(OPTIONS, shown, false)).toHaveLength(3);
    expect(ids(filterOptions(OPTIONS, shown, true))).toEqual(["cement-opc-53"]);
  });

  it("offers everything once the box is cleared to search afresh", () => {
    // Clearing the field to type a new search must not leave the list empty.
    expect(filterOptions(OPTIONS, "", true)).toHaveLength(3);
    expect(ids(filterOptions(OPTIONS, "bag", true))).toEqual(["cement-opc-53"]);
  });

  it("matches on the unit shown in the label", () => {
    // "cft" only appears in the unit suffix, so this proves the whole label is
    // searched and not just the material name.
    expect(ids(filterOptions(OPTIONS, "cft"))).toEqual(["aggregate-20"]);
  });
});

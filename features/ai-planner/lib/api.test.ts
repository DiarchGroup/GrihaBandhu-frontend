import { describe, expect, it } from "vitest";
import { toImageSrc, toPlan } from "./api";

const PROJECT = "proj_1";
const PREFIX = `/api/v1/projects/${PROJECT}/ai-planner/`;

describe("toImageSrc", () => {
  it("accepts a relative path under this project's planner prefix", () => {
    expect(toImageSrc(PROJECT, { url: `${PREFIX}images/plimg_1` })).toBe(
      `${PREFIX}images/plimg_1`
    );
  });

  it("reduces an absolute URL to its path so the same-origin rewrite applies", () => {
    expect(
      toImageSrc(PROJECT, {
        url: `https://api.grihabandhu.com${PREFIX}images/plimg_1`,
      })
    ).toBe(`${PREFIX}images/plimg_1`);
  });

  it("builds the URL from an id when no url is given", () => {
    expect(toImageSrc(PROJECT, { id: "plimg_2" })).toBe(`${PREFIX}images/plimg_2`);
  });

  it("encodes a crafted id instead of letting it escape the path", () => {
    expect(toImageSrc(PROJECT, { id: "../../secret" })).toBe(
      `${PREFIX}images/..%2F..%2Fsecret`
    );
  });

  // The reference arrives inside AI-generated output, so anything that is not
  // this project's own image route must never reach an <img src>.
  it.each([
    ["a foreign origin", { url: "https://evil.example.com/steal.png" }],
    ["a path outside the planner prefix", { url: "/api/v1/projects/proj_1/designs" }],
    ["another project's prefix", { url: "/api/v1/projects/proj_2/ai-planner/images/x" }],
    ["a javascript: URL", { url: "javascript:alert(1)" }],
    ["a data: URL", { url: "data:image/png;base64,AAAA" }],
    ["a protocol-relative URL", { url: "//evil.example.com/x.png" }],
    ["an empty url", { url: "" }],
    ["a non-string url", { url: 42 }],
    ["no usable field", { floor: "Ground floor" }],
    ["a non-object entry", "nope"],
  ])("rejects %s", (_label, entry) => {
    expect(toImageSrc(PROJECT, entry)).toBeNull();
  });

  it("scopes acceptance to the project it was asked about", () => {
    const src = `${PREFIX}images/plimg_1`;
    expect(toImageSrc(PROJECT, { url: src })).toBe(src);
    expect(toImageSrc("proj_2", { url: src })).toBeNull();
  });
});

describe("toPlan", () => {
  const full = {
    sessionId: "planner_1",
    result: {
      summary: "A 3BHK concept",
      rooms: [{ name: "Living", size: "18x14 ft", floor: "Ground floor" }],
      extraInfo: "Cross-ventilated",
      estimatedCost: "82 lakh",
      vastuScore: "8/10",
      nextStep: "Review with an architect",
      floorPlans: [
        {
          id: "plimg_1",
          floor: "Ground floor",
          drawingType: "floor-plan",
          url: `${PREFIX}images/plimg_1`,
        },
      ],
    },
  };

  it("reads a { result } body", () => {
    const plan = toPlan(PROJECT, full);

    expect(plan).toMatchObject({
      summary: "A 3BHK concept",
      estimatedCost: "82 lakh",
      vastuScore: "8/10",
    });
    expect(plan?.rooms).toHaveLength(1);
    expect(plan?.drawings).toEqual([
      {
        id: "plimg_1",
        floor: "Ground floor",
        drawingType: "floor-plan",
        src: `${PREFIX}images/plimg_1`,
      },
    ]);
  });

  it("reads through a { data } envelope", () => {
    expect(toPlan(PROJECT, { data: full })?.summary).toBe("A 3BHK concept");
  });

  it("reads a bare plan body", () => {
    expect(toPlan(PROJECT, full.result)?.summary).toBe("A 3BHK concept");
  });

  // A degraded 201 from a partially-failed agent run must render thin, not crash.
  it("survives every field being absent", () => {
    expect(toPlan(PROJECT, {})).toEqual({
      summary: "",
      rooms: [],
      extraInfo: "",
      estimatedCost: "",
      vastuScore: "",
      nextStep: "",
      floors: [],
      drawings: [],
    });
  });

  it("keeps the floors a plan covers, so a floor with no drawing stays visible", () => {
    const plan = toPlan(PROJECT, {
      floors: ["Ground floor", "First floor", 42, ""],
      floorPlans: [
        { id: "plimg_1", floor: "Ground floor", drawingType: "floor-plan" },
      ],
    });

    expect(plan?.floors).toEqual(["Ground floor", "First floor"]);
    expect(plan?.drawings).toHaveLength(1);
  });

  it("returns null for a non-object payload", () => {
    expect(toPlan(PROJECT, null)).toBeNull();
    expect(toPlan(PROJECT, "nope")).toBeNull();
  });

  // The stub provider (no OPENAI_API_KEY on the backend) returns this.
  it("handles an empty floorPlans array", () => {
    expect(toPlan(PROJECT, { summary: "s", floorPlans: [] })?.drawings).toEqual([]);
  });

  it("drops a drawing with an unknown drawingType", () => {
    const plan = toPlan(PROJECT, {
      floorPlans: [
        { id: "a", floor: "G", drawingType: "hologram", url: `${PREFIX}images/a` },
        { id: "b", floor: "G", drawingType: "electrical", url: `${PREFIX}images/b` },
      ],
    });

    expect(plan?.drawings.map((d) => d.id)).toEqual(["b"]);
  });

  it("drops a drawing whose URL fails validation", () => {
    const plan = toPlan(PROJECT, {
      floorPlans: [
        { id: "a", floor: "G", drawingType: "floor-plan", url: "https://evil.example.com/x.png" },
      ],
    });

    expect(plan?.drawings).toEqual([]);
  });

  it("accepts snake_case drawing_type from a looser payload", () => {
    const plan = toPlan(PROJECT, {
      floorPlans: [{ id: "a", floor: "G", drawing_type: "plumbing", url: `${PREFIX}images/a` }],
    });

    expect(plan?.drawings[0]?.drawingType).toBe("plumbing");
  });

  it("drops non-object room entries instead of emitting holes", () => {
    const plan = toPlan(PROJECT, { rooms: [null, "nope", { name: "Living" }] });

    expect(plan?.rooms).toEqual([{ name: "Living", size: "", floor: "" }]);
  });

  it("reads a `drawings` key as well as `floorPlans`", () => {
    const plan = toPlan(PROJECT, {
      drawings: [{ id: "a", floor: "G", drawingType: "vastu", url: `${PREFIX}images/a` }],
    });

    expect(plan?.drawings).toHaveLength(1);
  });
});

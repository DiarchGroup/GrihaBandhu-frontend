import { describe, expect, it } from "vitest";
import { plannerDesignRevision } from "./planner-design-revision";

describe("plannerDesignRevision", () => {
  it("is deterministic, compact, and changes with the planner source", async () => {
    const plan = {
      summary: "Two-floor home",
      drawings: [
        { id: "drawing-ground-floor-with-a-very-long-generated-identifier" },
        { id: "drawing-first-floor-with-a-very-long-generated-identifier" },
      ],
    };

    const revision = await plannerDesignRevision("planner_session_1", plan);

    await expect(plannerDesignRevision("planner_session_1", plan)).resolves.toBe(revision);
    await expect(
      plannerDesignRevision("planner_session_1", { ...plan, summary: "Changed plan" }),
    ).resolves.toBe(revision);
    await expect(
      plannerDesignRevision("planner_session_1", { ...plan, drawings: [{ id: "new-drawing" }] }),
    ).resolves.not.toBe(revision);
    expect(revision).toHaveLength(72);
  });
});

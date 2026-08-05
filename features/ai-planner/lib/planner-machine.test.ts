import { describe, expect, it } from "vitest";
import {
  currentStep,
  drawingCount,
  initialPlannerState,
  isGenerateReady,
  isOverDrawingBudget,
  missingRequiredFields,
  plannerReducer,
  toAnswers,
  toGeneratePayload,
  type PlannerAction,
  type PlannerState,
} from "./planner-machine";
import {
  MAX_DRAWINGS,
  PLANNER_STEPS,
  REQUIRED_FIELDS,
  type PlannerFieldId,
} from "./planner-steps";

function run(actions: PlannerAction[], from = initialPlannerState()): PlannerState {
  return actions.reduce(plannerReducer, from);
}

const answer = (
  field: PlannerFieldId,
  value: string | string[] | number,
  label = String(value)
): PlannerAction => ({ type: "answer", field, value, label });

// Answers every required field, which is what unlocks Generate.
const ALL_REQUIRED: PlannerAction[] = [
  answer("bhk", "3", "3 BHK"),
  answer("kitchen", "open modular", "Open modular"),
  answer("specials", ["pooja room"], "Pooja room"),
  answer("features", [], "None"),
  answer("vastu", "balanced", "Balanced"),
];

describe("initial state", () => {
  it("opens on the first step with a greeting and its question", () => {
    const state = initialPlannerState();

    expect(state.stepIndex).toBe(0);
    expect(currentStep(state)?.id).toBe(PLANNER_STEPS[0].id);
    expect(state.transcript.map((m) => m.kind)).toEqual(["system", "question"]);
    expect(state.phase).toBe("gathering");
  });
});

describe("answering", () => {
  it("records the answer and advances to the next step", () => {
    const state = run([answer("bhk", "3", "3 BHK")]);

    expect(state.answers.bhk).toBe("3");
    expect(state.stepIndex).toBe(1);
    expect(state.transcript.at(-1)?.kind).toBe("question");
    expect(state.transcript.some((m) => m.kind === "answer" && m.text === "3 BHK")).toBe(
      true
    );
  });

  it("tags the answer bubble with its step so it can be edited", () => {
    const state = run([answer("bhk", "3", "3 BHK")]);
    const bubble = state.transcript.find((m) => m.kind === "answer");

    expect(bubble?.stepId).toBe("bhk");
  });

  it("advances past a skipped optional step without recording an answer", () => {
    const state = run([answer("bhk", "3"), { type: "skip", field: "floors" }]);

    expect(state.answers.floors).toBeUndefined();
    expect(state.stepIndex).toBe(2);
  });
});

// The whole point of the design: a free-typed question gets an answer without
// losing the user's place in the sequence.
describe("free-typed advice", () => {
  it("leaves stepIndex, answers and editing untouched", () => {
    const before = run([answer("bhk", "3", "3 BHK")]);

    const after = run(
      [
        { type: "advice/sent", id: "u1", text: "what slab thickness?" },
        {
          type: "advice/received",
          id: "b1",
          text: "125mm is typical.",
          sessionId: "planner_1",
        },
      ],
      before
    );

    expect(after.stepIndex).toBe(before.stepIndex);
    expect(after.answers).toEqual(before.answers);
    expect(after.editing).toBe(before.editing);
  });

  it("captures the sessionId from the first reply and then keeps it", () => {
    const state = run([
      { type: "advice/sent", id: "u1", text: "hi" },
      { type: "advice/received", id: "b1", text: "hello", sessionId: "planner_1" },
      { type: "advice/sent", id: "u2", text: "again" },
      { type: "advice/received", id: "b2", text: "sure", sessionId: "planner_2" },
    ]);

    expect(state.sessionId).toBe("planner_1");
  });

  it("re-orients the user by repeating the pending question", () => {
    const state = run([
      { type: "advice/sent", id: "u1", text: "q" },
      { type: "advice/received", id: "b1", text: "a", sessionId: "planner_1" },
    ]);

    const last = state.transcript.at(-1);
    expect(last?.kind).toBe("system");
    expect(last?.text).toContain(PLANNER_STEPS[0].question);
  });

  it("does not repeat a question once every step is done", () => {
    const done = run([...ALL_REQUIRED, { type: "skip", field: "drawingTypes" }]);

    const state = run(
      [
        { type: "advice/sent", id: "u1", text: "q" },
        { type: "advice/received", id: "b1", text: "a", sessionId: "planner_1" },
      ],
      done
    );

    expect(state.transcript.at(-1)?.text).toBe("a");
  });

  it("surfaces a failed advice call without disturbing the sequence", () => {
    const before = run([answer("bhk", "3")]);
    const after = run(
      [{ type: "advice/failed", id: "b1", message: "Too many requests" }],
      before
    );

    expect(after.stepIndex).toBe(before.stepIndex);
    expect(after.transcript.at(-1)?.text).toBe("Too many requests");
  });
});

describe("editing an earlier answer", () => {
  it("targets that step without moving the cursor", () => {
    const before = run(ALL_REQUIRED);
    const editing = plannerReducer(before, { type: "edit", field: "bhk" });

    expect(editing.editing).toBe("bhk");
    expect(currentStep(editing)?.id).toBe("bhk");
    expect(editing.stepIndex).toBe(before.stepIndex);
  });

  it("does not rewind the flow when the edited answer is submitted", () => {
    const before = run(ALL_REQUIRED);

    const after = run(
      [
        { type: "edit", field: "bhk" },
        answer("bhk", "4", "4 BHK"),
      ],
      before
    );

    expect(after.answers.bhk).toBe("4");
    expect(after.stepIndex).toBe(before.stepIndex);
    expect(after.editing).toBeNull();
  });

  it("replaces the old answer bubble rather than appending a duplicate", () => {
    const state = run([
      answer("bhk", "3", "3 BHK"),
      { type: "edit", field: "bhk" },
      answer("bhk", "4", "4 BHK"),
    ]);

    const bubbles = state.transcript.filter((m) => m.stepId === "bhk");
    expect(bubbles).toHaveLength(1);
    expect(bubbles[0].text).toBe("4 BHK");
  });

  it("cancels back to the pending step", () => {
    const state = run([
      answer("bhk", "3"),
      { type: "edit", field: "bhk" },
      { type: "edit/cancel" },
    ]);

    expect(state.editing).toBeNull();
    expect(currentStep(state)?.id).toBe(PLANNER_STEPS[1].id);
  });
});

describe("isGenerateReady", () => {
  it("is false until every required field is answered", () => {
    let state = initialPlannerState();
    expect(isGenerateReady(state)).toBe(false);

    for (const action of ALL_REQUIRED.slice(0, -1)) {
      state = plannerReducer(state, action);
      expect(isGenerateReady(state)).toBe(false);
    }

    state = plannerReducer(state, ALL_REQUIRED.at(-1)!);
    expect(isGenerateReady(state)).toBe(true);
  });

  // "None" is a real answer, so an empty array must not read as unanswered.
  it("is true with an empty specials array", () => {
    const state = run([
      answer("bhk", "3"),
      answer("kitchen", "island"),
      answer("specials", [], "None"),
      answer("features", [], "None"),
      answer("vastu", "strict"),
    ]);

    expect(state.answers.specials).toEqual([]);
    expect(isGenerateReady(state)).toBe(true);
  });

  it("is false while generating", () => {
    const state = run([...ALL_REQUIRED, { type: "generate/started" }]);
    expect(isGenerateReady(state)).toBe(false);
  });

  it("names exactly what is missing", () => {
    const state = run([answer("bhk", "3")]);
    expect(missingRequiredFields(state)).toEqual(
      REQUIRED_FIELDS.filter((f) => f !== "bhk")
    );
  });
});

describe("toGeneratePayload", () => {
  it("omits absent optionals rather than sending undefined", () => {
    const payload = toGeneratePayload(run(ALL_REQUIRED));

    expect(Object.values(payload).every((v) => v !== undefined && v !== null)).toBe(true);
    expect("plotSize" in payload).toBe(false);
    expect("budget" in payload).toBe(false);
    expect("floors" in payload).toBe(false);
    expect("sessionId" in payload).toBe(false);
  });

  // The backend's ValidationPipe uses forbidNonWhitelisted, so an extra key 400s.
  it("emits no key outside the backend whitelist", () => {
    const payload = toGeneratePayload(
      run([
        ...ALL_REQUIRED,
        answer("floors", 2),
        answer("plotSize", "30x50 ft"),
        answer("budget", "85 lakh"),
        answer("drawingTypes", ["floor-plan"], "Floor plan"),
      ])
    );

    expect(Object.keys(payload).sort()).toEqual(
      [
        "bhk",
        "budget",
        "drawingTypes",
        "features",
        "floors",
        "kitchen",
        "plotSize",
        "specials",
        "vastu",
      ].sort()
    );
  });

  it("defaults drawingTypes to floor-plan", () => {
    expect(toGeneratePayload(run(ALL_REQUIRED)).drawingTypes).toEqual(["floor-plan"]);
  });

  it("includes sessionId once a chat thread exists, so the plan attaches to it", () => {
    const state = run(
      [
        { type: "advice/sent", id: "u1", text: "hi" },
        { type: "advice/received", id: "b1", text: "hello", sessionId: "planner_7" },
      ],
      run(ALL_REQUIRED)
    );

    expect(toGeneratePayload(state).sessionId).toBe("planner_7");
  });

  it("clamps drawingTypes so floors × types never exceeds the cap", () => {
    const payload = toGeneratePayload(
      run([
        ...ALL_REQUIRED,
        answer("floors", 4),
        answer("drawingTypes", ["floor-plan", "electrical", "plumbing"], "3 types"),
      ])
    );

    expect(payload.floors! * payload.drawingTypes!.length).toBeLessThanOrEqual(
      MAX_DRAWINGS
    );
    expect(payload.drawingTypes).toEqual(["floor-plan"]);
  });

  it("allows the full budget on a single floor", () => {
    const payload = toGeneratePayload(
      run([
        ...ALL_REQUIRED,
        answer("floors", 1),
        answer(
          "drawingTypes",
          ["floor-plan", "electrical", "plumbing", "vastu"],
          "4 types"
        ),
      ])
    );

    expect(payload.drawingTypes).toHaveLength(4);
  });
});

describe("drawing budget", () => {
  it("multiplies floors by drawing types", () => {
    expect(drawingCount({ floors: 2, drawingTypes: ["floor-plan", "electrical"] })).toBe(
      4
    );
    expect(drawingCount({})).toBe(1);
  });

  it("flags a request over the cap", () => {
    expect(isOverDrawingBudget({ floors: 3, drawingTypes: ["floor-plan", "vastu"] })).toBe(
      true
    );
    expect(isOverDrawingBudget({ floors: 2, drawingTypes: ["floor-plan"] })).toBe(false);
  });
});

describe("generate lifecycle", () => {
  it("treats an abort as recoverable, not failed", () => {
    const state = run([
      ...ALL_REQUIRED,
      { type: "generate/started" },
      { type: "generate/aborted" },
    ]);

    expect(state.phase).toBe("aborted");
    expect(state.error).toBeNull();
  });

  it("keeps the upstream message on failure", () => {
    const state = run([
      { type: "generate/started" },
      { type: "generate/failed", message: "AI planner is not configured." },
    ]);

    expect(state.phase).toBe("failed");
    expect(state.error).toBe("AI planner is not configured.");
  });

  it("records the returned sessionId on success", () => {
    const state = run([
      { type: "generate/started" },
      { type: "generate/succeeded", sessionId: "planner_9" },
    ]);

    expect(state.phase).toBe("done");
    expect(state.sessionId).toBe("planner_9");
  });
});

describe("reset", () => {
  it("returns a blank interview with no session or answers", () => {
    const before = run([
      ...ALL_REQUIRED,
      { type: "generate/started" },
      { type: "generate/succeeded", sessionId: "planner_old" },
    ]);

    const state = plannerReducer(before, { type: "reset" });

    expect(state).toEqual(initialPlannerState());
    expect(isGenerateReady(state)).toBe(false);
  });
});

describe("hydrate", () => {
  it("restores a persisted session and resumes past its answered steps", () => {
    const state = plannerReducer(initialPlannerState(), {
      type: "hydrate",
      sessionId: "planner_5",
      transcript: [
        { id: "m1", sender: "user", text: "3 bhk please", kind: "advice" },
      ],
      answers: { bhk: "3", kitchen: "island", vastu: "strict" },
    });

    expect(state.sessionId).toBe("planner_5");
    expect(state.phase).toBe("done");
    expect(state.answers.bhk).toBe("3");
    expect(state.transcript).toHaveLength(1);
    // vastu is index 5, so the cursor resumes at 6.
    expect(state.stepIndex).toBe(6);
  });

  // A persisted session whose preferences blob is missing must not wipe answers
  // the user has already given in this sitting.
  it("keeps existing answers when the persisted session has none", () => {
    const before = run(ALL_REQUIRED);

    const state = plannerReducer(before, {
      type: "hydrate",
      sessionId: "planner_5",
      transcript: [],
      answers: {},
    });

    expect(state.answers).toEqual(before.answers);
    expect(state.stepIndex).toBe(before.stepIndex);
    expect(isGenerateReady(state)).toBe(true);
  });

  it("never rewinds the cursor behind where the interview already got to", () => {
    const before = run(ALL_REQUIRED);

    const state = plannerReducer(before, {
      type: "hydrate",
      sessionId: "planner_5",
      transcript: [],
      answers: { bhk: "3" },
    });

    expect(state.stepIndex).toBeGreaterThanOrEqual(before.stepIndex);
  });

  it("keeps the greeting when the persisted session has no messages", () => {
    const before = initialPlannerState();
    const state = plannerReducer(before, {
      type: "hydrate",
      sessionId: "planner_5",
      transcript: [],
      answers: {},
    });

    expect(state.transcript).toEqual(before.transcript);
    expect(state.stepIndex).toBe(0);
  });
});

describe("toAnswers", () => {
  it("restores only known fields and drops the rest", () => {
    expect(
      toAnswers({
        bhk: "3",
        floors: 2,
        specials: ["pooja room", 42],
        drawingTypes: ["floor-plan"],
        sessionId: "planner_1",
        nonsense: true,
      })
    ).toEqual({
      bhk: "3",
      floors: 2,
      specials: ["pooja room"],
      drawingTypes: ["floor-plan"],
    });
  });

  it("returns an empty object for a non-object blob", () => {
    expect(toAnswers(null)).toEqual({});
    expect(toAnswers("nope")).toEqual({});
  });
});

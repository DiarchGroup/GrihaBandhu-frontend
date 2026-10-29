import type { FloorSpec, GeneratePayload, PlannerHistoryEntry } from "./api";
import {
  PLANNER_STEPS,
  REQUIRED_FIELDS,
  stepIndexOf,
  type PlannerFieldId,
} from "./planner-steps";

export type PlannerAnswers = {
  bhk?: string;
  kitchen?: string;
  specials?: string[];
  features?: string[];
  vastu?: string;
  plotSize?: string;
  budget?: string;
  floors?: number;
  // Not a step: set by a floor-wise revision of a generated plan. While present
  // it, not the auto-allocator, decides which rooms sit on which floor.
  floorSpecs?: FloorSpec[];
};

// Re-answering any of these changes what the house contains, so a revision made
// against the old layout no longer describes it.
const LAYOUT_FIELDS: readonly PlannerFieldId[] = [
  "bhk",
  "floors",
  "kitchen",
  "specials",
  "features",
];

export type PlannerMessage = {
  id: string;
  sender: "user" | "bot";
  text: string;
  kind: "question" | "answer" | "advice" | "system";
  // Present on answer bubbles, which is what renders the edit affordance.
  stepId?: PlannerFieldId;
};

export type PlannerPhase =
  "gathering" | "generating" | "aborted" | "done" | "failed";

export type PlannerState = {
  answers: PlannerAnswers;
  // Cursor into PLANNER_STEPS. Equal to PLANNER_STEPS.length once every step has
  // been answered or skipped.
  stepIndex: number;
  // Non-null while re-answering an earlier field.
  editing: PlannerFieldId | null;
  transcript: PlannerMessage[];
  sessionId: string | null;
  phase: PlannerPhase;
  error: string | null;
};

export type PlannerAction =
  | {
      type: "answer";
      field: PlannerFieldId;
      value: string | string[] | number;
      label: string;
    }
  | { type: "skip"; field: PlannerFieldId }
  | { type: "edit"; field: PlannerFieldId }
  | { type: "edit/cancel" }
  | { type: "floors/revised"; floorSpecs: FloorSpec[] }
  | { type: "advice/sent"; id: string; text: string }
  | { type: "advice/received"; id: string; text: string; sessionId: string }
  | { type: "advice/failed"; id: string; message: string }
  | { type: "generate/started" }
  | { type: "job/accepted"; sessionId: string }
  | { type: "generate/succeeded"; sessionId: string }
  | { type: "generate/aborted" }
  | { type: "generate/failed"; message: string }
  // Fresh interview in this tab. Does not delete server history — the next
  // generate/chat omits sessionId and mints a new session.
  | { type: "reset" }
  | {
      type: "hydrate";
      sessionId: string | null;
      transcript: PlannerMessage[];
      answers: PlannerAnswers;
    };

const GREETING =
  "I'm your GrihaBandhu design assistant. Answer a few questions and I'll draw up a plan - you can also just type a question at any point.";

export function initialPlannerState(): PlannerState {
  return {
    answers: {},
    stepIndex: 0,
    editing: null,
    transcript: [
      { id: "greeting", sender: "bot", text: GREETING, kind: "system" },
      questionBubble(0),
    ].filter((m): m is PlannerMessage => m !== null),
    sessionId: null,
    phase: "gathering",
    error: null,
  };
}

function questionBubble(index: number): PlannerMessage {
  const step = PLANNER_STEPS[index];
  return {
    id: step ? `q-${step.id}` : "q-done",
    sender: "bot",
    kind: "question",
    text: step
      ? step.question
      : "That's everything I need. Generate the plan whenever you're ready.",
  };
}

// Appends a bubble, replacing any earlier bubble with the same id so re-asking a
// question after an edit does not duplicate it.
function append(
  transcript: PlannerMessage[],
  ...messages: PlannerMessage[]
): PlannerMessage[] {
  const ids = new Set(messages.map((m) => m.id));
  return [...transcript.filter((m) => !ids.has(m.id)), ...messages];
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case "answer": {
      const index = stepIndexOf(action.field);
      // Editing must not rewind the flow: the cursor only ever moves forward.
      const nextIndex = state.editing
        ? Math.max(state.stepIndex, index + 1)
        : index + 1;

      const answers = { ...state.answers, [action.field]: action.value };
      if (LAYOUT_FIELDS.includes(action.field)) delete answers.floorSpecs;

      return {
        ...state,
        answers,
        stepIndex: nextIndex,
        editing: null,
        transcript: append(
          state.transcript,
          {
            id: `a-${action.field}`,
            sender: "user",
            kind: "answer",
            text: action.label,
            stepId: action.field,
          },
          questionBubble(nextIndex),
        ),
      };
    }

    case "skip": {
      const nextIndex = Math.max(
        state.stepIndex,
        stepIndexOf(action.field) + 1,
      );
      return {
        ...state,
        editing: null,
        stepIndex: nextIndex,
        transcript: append(state.transcript, questionBubble(nextIndex)),
      };
    }

    case "edit":
      return { ...state, editing: action.field };

    case "edit/cancel":
      return { ...state, editing: null };

    case "floors/revised":
      return {
        ...state,
        answers: reviseAnswers(state.answers, action.floorSpecs),
      };

    // Free-typed advice deliberately touches ONLY the transcript (and sessionId
    // on the first reply). stepIndex, answers and editing are untouched by
    // construction, which is what stops a question from derailing the sequence.
    case "advice/sent":
      return {
        ...state,
        transcript: append(state.transcript, {
          id: action.id,
          sender: "user",
          kind: "advice",
          text: action.text,
        }),
      };

    case "advice/received": {
      const transcript = append(state.transcript, {
        id: action.id,
        sender: "bot",
        kind: "advice",
        text: action.text,
      });

      // Re-orient the user if the pending question has scrolled out of the tail.
      const pending = PLANNER_STEPS[state.stepIndex];
      const withNudge = pending
        ? append(transcript, {
            id: `resume-${pending.id}-${action.id}`,
            sender: "bot",
            kind: "system",
            text: `Back to it - ${pending.question}`,
          })
        : transcript;

      return {
        ...state,
        sessionId: state.sessionId ?? action.sessionId ?? null,
        transcript: withNudge,
      };
    }

    case "advice/failed":
      return {
        ...state,
        transcript: append(state.transcript, {
          id: action.id,
          sender: "bot",
          kind: "system",
          text: action.message,
        }),
      };

    case "job/accepted":
      return {
        ...state,
        sessionId: action.sessionId,
        phase: "generating",
        error: null,
      };

    case "generate/started":
      return { ...state, phase: "generating", error: null };

    case "generate/succeeded":
      return {
        ...state,
        phase: "done",
        error: null,
        sessionId: action.sessionId || state.sessionId,
      };

    // Not a failure: the plan is persisted server-side, so an aborted or
    // timed-out request may well have succeeded upstream.
    case "generate/aborted":
      return { ...state, phase: "aborted", error: null };

    case "generate/failed":
      return { ...state, phase: "failed", error: action.message };

    case "reset":
      return initialPlannerState();

    // Restoring must never destroy what the user has already told us: an empty
    // incoming transcript or answer set means "nothing to restore", not "clear
    // it". A persisted session whose preferences blob is absent would otherwise
    // wipe a completed interview.
    case "hydrate": {
      const answers = Object.keys(action.answers).length
        ? action.answers
        : state.answers;
      const answered = (Object.keys(answers) as PlannerFieldId[]).filter(
        (field) => stepIndexOf(field) >= 0,
      );
      const resumeIndex = answered.length
        ? Math.max(...answered.map((field) => stepIndexOf(field) + 1))
        : 0;

      return {
        ...state,
        sessionId: action.sessionId,
        answers,
        stepIndex: Math.max(
          state.stepIndex,
          Math.min(resumeIndex, PLANNER_STEPS.length),
        ),
        editing: null,
        transcript: action.transcript.length
          ? action.transcript
          : state.transcript,
        phase: "done",
        error: null,
      };
    }

    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export function currentStep(state: PlannerState) {
  if (state.editing) {
    return PLANNER_STEPS.find((step) => step.id === state.editing);
  }
  return PLANNER_STEPS[state.stepIndex];
}

// Key presence, not truthiness: specials: [] after choosing None is answered.
export function isGenerateReady(state: PlannerState): boolean {
  return (
    state.phase !== "generating" &&
    REQUIRED_FIELDS.every((field) => state.answers[field] !== undefined)
  );
}

export function missingRequiredFields(state: PlannerState): PlannerFieldId[] {
  return REQUIRED_FIELDS.filter((field) => state.answers[field] === undefined);
}

// Builds exactly the backend's whitelist. Absent optionals are omitted rather
// than sent as undefined/null: the backend's ValidationPipe runs with
// forbidNonWhitelisted, and a null where a string is expected is a 400.
export function toGeneratePayload(state: PlannerState): GeneratePayload {
  const a = state.answers;

  const payload: GeneratePayload = {
    bhk: a.bhk ?? "",
    kitchen: a.kitchen ?? "",
    specials: a.specials ?? [],
    features: a.features ?? [],
    vastu: a.vastu ?? "",
  };

  if (state.sessionId) payload.sessionId = state.sessionId;
  if (a.plotSize) payload.plotSize = a.plotSize;
  if (a.budget) payload.budget = a.budget;
  if (a.floors !== undefined) payload.floors = a.floors;
  if (a.floorSpecs?.length) payload.floorSpecs = a.floorSpecs;

  // No drawingTypes: generate renders one floor plan per floor and nothing else.
  // `floors` is capped at 5 by the schema on both sides, which is the whole
  // budget now that overlays are requested one at a time from Designs.
  return payload;
}

// Applies a floor-wise revision. A special the user removed from every floor
// must also leave `specials`: the backend gives any special missing from the
// explicit floors a home of its own, which would silently put it back.
export function reviseAnswers(
  answers: PlannerAnswers,
  floorSpecs: FloorSpec[],
): PlannerAnswers {
  const placed = new Set(
    floorSpecs.flatMap((spec) => spec.rooms.map((room) => room.toLowerCase())),
  );
  return {
    ...answers,
    floorSpecs,
    ...(answers.specials
      ? {
          specials: answers.specials.filter((s) => placed.has(s.toLowerCase())),
        }
      : {}),
  };
}

// Rebuilds a transcript from a persisted session's messages.
export function toTranscript(
  messages: PlannerHistoryEntry[],
): PlannerMessage[] {
  return messages.map((entry) => ({
    id: entry.id,
    sender: entry.sender,
    text: entry.message,
    kind: "advice",
  }));
}

// Recovers the answers from a persisted session's preferences blob. Only fields
// the step flow knows about are restored; anything else is ignored.
export function toAnswers(preferences: unknown): PlannerAnswers {
  if (!preferences || typeof preferences !== "object") return {};
  const raw = preferences as Record<string, unknown>;

  const answers: PlannerAnswers = {};
  if (typeof raw.bhk === "string") answers.bhk = raw.bhk;
  if (typeof raw.kitchen === "string") answers.kitchen = raw.kitchen;
  if (typeof raw.vastu === "string") answers.vastu = raw.vastu;
  if (typeof raw.plotSize === "string") answers.plotSize = raw.plotSize;
  if (typeof raw.budget === "string") answers.budget = raw.budget;
  if (typeof raw.floors === "number") answers.floors = raw.floors;
  if (Array.isArray(raw.specials)) {
    answers.specials = raw.specials.filter(
      (s): s is string => typeof s === "string",
    );
  }
  if (Array.isArray(raw.features)) {
    answers.features = raw.features.filter(
      (s): s is string => typeof s === "string",
    );
  }
  if (Array.isArray(raw.floorSpecs)) {
    const specs = raw.floorSpecs.flatMap((entry): FloorSpec[] => {
      if (!entry || typeof entry !== "object") return [];
      const spec = entry as Record<string, unknown>;
      if (typeof spec.floor !== "string" || !Array.isArray(spec.rooms))
        return [];
      return [
        {
          floor: spec.floor,
          rooms: spec.rooms.filter((r): r is string => typeof r === "string"),
          ...(typeof spec.notes === "string" && spec.notes
            ? { notes: spec.notes }
            : {}),
        },
      ];
    });
    if (specs.length) answers.floorSpecs = specs;
  }
  return answers;
}

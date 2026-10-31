import { durablePlannerRequest, type PlannerJob } from "./jobs";
import { DRAWING_TYPES, type DrawingType } from "./drawing-types";
import {
  fetchProjectResource,
  isForbidden,
  writeProjectResource,
  type Forbidden,
} from "@/lib/client/project-data";

export { DRAWING_TYPE_LABELS, type DrawingType } from "./drawing-types";

export type PlannerDrawing = {
  id: string;
  floor: string;
  drawingType: DrawingType;
  // Same-origin path, so the browser attaches wos_session automatically and
  // <a download> works. Never a foreign origin — see toImageSrc.
  src: string;
};

export type PlannerRoom = { name: string; size: string; floor: string };

export type PlannerPlan = {
  summary: string;
  rooms: PlannerRoom[];
  extraInfo: string;
  estimatedCost: string;
  vastuScore: string;
  nextStep: string;
  // Every floor the plan covers, whether or not its drawing rendered. A floor
  // here with no matching drawing is one whose image failed — the gallery offers
  // to render just that floor instead of leaving it silently absent.
  floors: string[];
  drawings: PlannerDrawing[];
};

export type PlannerHistoryEntry = {
  id: string;
  sender: "user" | "bot";
  message: string;
  createdAt: string;
};

export type PlannerSessionSummary = {
  id: string;
  createdAt: string;
  summary: string;
  hasPlan: boolean;
  drawingCount: number;
  messageCount: number;
};

export type PlannerSessionDetail = {
  sessionId: string;
  messageWindow?: { limit: number; hasEarlier: boolean };
  plan: PlannerPlan | null;
  messages: PlannerHistoryEntry[];
  preferences: unknown;
};

export type GeneratePayload = {
  sessionId?: string;
  bhk: string;
  kitchen: string;
  specials: string[];
  features: string[];
  vastu: string;
  plotSize?: string;
  budget?: string;
  floors?: number;
  // Explicit rooms per floor. Set by a floor-wise revision; overrides `floors`.
  floorSpecs?: FloorSpec[];
  // Floors a revision left alone: the backend keeps their drawings.
  keepFloors?: string[];
};

export type FloorSpec = { floor: string; rooms: string[]; notes?: string };

const RESOURCE = "ai-planner";

// ---------------------------------------------------------------------------
// Coercers. Backend responses and AI output are untrusted boundaries, so every
// field is narrowed here and anything unrecognised is dropped rather than
// rendered.
// ---------------------------------------------------------------------------

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string" && !!v)
    : [];
}

function asDrawingType(value: unknown): DrawingType | null {
  return typeof value === "string" &&
    (DRAWING_TYPES as readonly string[]).includes(value)
    ? (value as DrawingType)
    : null;
}

function imagePrefix(projectId: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/`;
}

function pathnameOf(value: string): string | null {
  try {
    const url = new URL(value, "http://internal.invalid");
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

// The image reference arrives inside an AI-generated plan, so it is never fed
// straight into an <img src>. Only a path under this project's own planner
// prefix is accepted; every other origin or path is discarded. This is also why
// next.config.ts needs no images.remotePatterns — adding one is what would make
// rendering an arbitrary AI-supplied URL possible.
export function toImageSrc(projectId: string, raw: unknown): string | null {
  const entry = asRecord(raw);
  if (!entry) return null;

  const prefix = imagePrefix(projectId);
  const url = entry.url ?? entry.imageUrl;

  if (typeof url === "string" && url) {
    const path = url.startsWith("/") ? url : pathnameOf(url);
    return path && path.startsWith(prefix) ? path : null;
  }

  const id = entry.id ?? entry.imageId;
  if (typeof id === "string" && id) {
    return `${prefix}images/${encodeURIComponent(id)}`;
  }

  return null;
}

function toDrawings(projectId: string, raw: unknown): PlannerDrawing[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((entry, index) => {
    const record = asRecord(entry);
    if (!record) return [];

    const drawingType = asDrawingType(
      record.drawingType ?? record.drawing_type,
    );
    const src = toImageSrc(projectId, record);
    if (!drawingType || !src) return [];

    const id =
      typeof record.id === "string" && record.id
        ? record.id
        : `drawing-${index}`;
    return [{ id, floor: asString(record.floor), drawingType, src }];
  });
}

function toRooms(raw: unknown): PlannerRoom[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) return [];
    return [
      {
        name: asString(record.name),
        size: asString(record.size),
        floor: asString(record.floor),
      },
    ];
  });
}

// Tolerates every field being absent. The backend can return a 201 with a
// degraded plan when the agent partially fails, so a thin plan must render thin
// rather than crash — and the UI renders only non-empty fields, so no invented
// placeholder is needed here.
export function toPlan(projectId: string, raw: unknown): PlannerPlan | null {
  const envelope = asRecord(raw);
  if (!envelope) return null;

  const body =
    asRecord(envelope.data) ??
    asRecord(envelope.result) ??
    asRecord(envelope.plan) ??
    envelope;

  // A nested envelope: { data: { result: {...} } }
  const source = asRecord(body.result) ?? asRecord(body.plan) ?? body;

  return {
    summary: asString(source.summary),
    rooms: toRooms(source.rooms),
    extraInfo: asString(source.extraInfo),
    estimatedCost: asString(source.estimatedCost),
    vastuScore: asString(source.vastuScore),
    nextStep: asString(source.nextStep),
    floors: asStrings(source.floors),
    drawings: toDrawings(projectId, source.floorPlans ?? source.drawings),
  };
}

function toHistory(raw: unknown): PlannerHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry, index) => {
    const record = asRecord(entry);
    if (!record) return [];
    const message = asString(record.message);
    if (!message) return [];
    return [
      {
        id:
          typeof record.id === "string" && record.id
            ? record.id
            : `msg-${index}`,
        sender: record.sender === "user" ? "user" : "bot",
        message,
        createdAt: asString(record.createdAt ?? record.created_at),
      },
    ];
  });
}

function toSessionSummaries(raw: unknown): PlannerSessionSummary[] {
  const envelope = asRecord(raw);
  const list = envelope
    ? (asRecord(envelope.data)?.sessions ?? envelope.sessions)
    : null;
  if (!Array.isArray(list)) return [];

  return list.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record || typeof record.id !== "string" || !record.id) return [];
    return [
      {
        id: record.id,
        createdAt: asString(record.createdAt ?? record.created_at),
        summary: asString(record.summary),
        hasPlan: record.hasPlan === true,
        drawingCount:
          typeof record.drawingCount === "number" ? record.drawingCount : 0,
        messageCount:
          typeof record.messageCount === "number" ? record.messageCount : 0,
      },
    ];
  });
}

// ---------------------------------------------------------------------------
// Calls
// ---------------------------------------------------------------------------

// A 403 on a read means the project itself became unreachable. Unlike a
// read-only widget that can simply hide itself, the planner has nothing left
// to show, so this surfaces as an error rather than a silent empty state.
// Writes throw with the BFF's error text directly (see writeProjectResource).
function assertVisible<T>(payload: T | Forbidden): T {
  if (isForbidden(payload)) {
    throw new Error("You no longer have access to this project.");
  }
  return payload;
}

export async function postPlannerChat(
  projectId: string,
  input: { sessionId?: string; message: string },
  signal?: AbortSignal,
): Promise<{ sessionId: string; reply: string }> {
  // writeProjectResource throws on 403 with the BFF's error text; no FORBIDDEN
  // sentinel on the write path (see project-data.ts).
  const payload = await writeProjectResource<unknown>(
    projectId,
    `${RESOURCE}/chat`,
    input,
    {
      ...(signal ? { signal } : {}),
    },
  );

  const body = asRecord(payload);
  const source = asRecord(body?.data) ?? body;

  return {
    sessionId: asString(source?.sessionId),
    reply: asString(source?.reply),
  };
}

export async function postPlannerGenerate(
  projectId: string,
  payload: GeneratePayload,
  signal?: AbortSignal,
  onAccepted?: (job: PlannerJob) => void,
): Promise<{ sessionId: string; plan: PlannerPlan }> {
  const raw = await durablePlannerRequest(
    projectId,
    "generate",
    payload,
    signal,
    onAccepted,
  );

  const body = asRecord(raw);
  const source = asRecord(body?.data) ?? body;

  // The durable transport validates the kind/session/nonempty result before
  // retiring its retry UUID. Never manufacture a successful empty plan here.
  return {
    sessionId: asString(source?.sessionId),
    plan: toPlan(projectId, source)!,
  };
}

// Renders one more drawing for one floor of a saved session. The planner only
// ever produces floor plans; this is how the Designs page adds an electrical,
// plumbing or vastu overlay to a floor — or redraws its plan — one at a time.
// Overlays are edited from the stored floor plan, so the backend 400s when that
// floor has no plan yet.
export async function postPlannerDrawing(
  projectId: string,
  input: { sessionId: string; floor: string; drawingType: DrawingType },
  signal?: AbortSignal,
): Promise<PlannerDrawing> {
  const raw = await durablePlannerRequest(projectId, "drawings", input, signal);

  const body = asRecord(raw);
  // toImageSrc drops anything that is not a path under this project's planner
  // prefix, so a null here means the response was unusable, not that it 404'd.
  // The transport has already checked the drawing contract and exact scoped URL.
  return toDrawings(projectId, [asRecord(body?.data) ?? body])[0];
}

export async function fetchPlannerSessions(
  projectId: string,
): Promise<PlannerSessionSummary[]> {
  const payload = assertVisible(
    await fetchProjectResource<unknown>(projectId, `${RESOURCE}/sessions`),
  );
  return toSessionSummaries(payload);
}

export async function fetchPlannerSession(
  projectId: string,
  sessionId: string,
): Promise<PlannerSessionDetail> {
  const payload = assertVisible(
    await fetchProjectResource<unknown>(
      projectId,
      `${RESOURCE}/sessions/${encodeURIComponent(sessionId)}`,
    ),
  );

  const body = asRecord(payload);
  const source = asRecord(body?.data) ?? body;

  return {
    sessionId: asString(source?.id) || sessionId,
    plan: source?.plan ? toPlan(projectId, source.plan) : null,
    messages: toHistory(source?.messages),
    preferences: source?.preferences ?? null,
    messageWindow: (() => {
      const window = asRecord(source?.messageWindow);
      return typeof window?.limit === "number" &&
        Number.isInteger(window.limit) &&
        window.limit > 0 &&
        window.limit <= 200 &&
        typeof window.hasEarlier === "boolean"
        ? { limit: window.limit, hasEarlier: window.hasEarlier }
        : undefined;
    })(),
  };
}

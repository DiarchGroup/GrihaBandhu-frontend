import { NextResponse } from "next/server";
import { PERMISSIONS } from "@/lib/permissions";
import { plannerPreferencesSchema } from "@/lib/server/validation";
import { MAX_DRAWINGS } from "@/features/ai-planner/lib/drawing-types";
import { proxyProjectWrite } from "../../_proxy";

type Params = { params: Promise<{ projectId: string }> };

// The backend renders one drawing per floor × drawing type (floor-plan then
// overlays via edit), each ~45–90s on gpt-image-2. Two floors × two types can
// take 4–6 minutes; 3 minutes was cutting the request off mid-stream and
// surface as "Upstream unavailable".
const GENERATE_TIMEOUT_MS = 360_000;

// Inert on the self-hosted Node/standalone build this deploys as, but it is the
// documented ceiling and the value that matters if this ever runs on Vercel.
// The real constraint is the reverse proxy in front of the container: an ALB or
// nginx default read timeout of 60s kills this request no matter what is set
// here. See docs/exec-plans/active/ai-planner-backend-integration.md.
export const maxDuration = 300;

export async function POST(request: Request, { params }: Params) {
  const { projectId } = await params;

  // Read the body once here to enforce the drawing cap; proxyProjectWrite needs
  // its own read, so hand it a clone.
  const preview = await request
    .clone()
    .json()
    .catch(() => null);
  const overBudget = countDrawings(preview);
  if (overBudget > MAX_DRAWINGS) {
    return NextResponse.json(
      {
        error: `Too many drawings requested (${overBudget}). Ask for at most ${MAX_DRAWINGS} at a time.`,
      },
      { status: 400 }
    );
  }

  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/generate`,
    plannerPreferencesSchema,
    { timeoutMs: GENERATE_TIMEOUT_MS }
  );
}

// floors × drawingTypes, matching how the backend agent fans out. Returns 0 when
// the shape is unreadable, leaving the real complaint to schema validation.
function countDrawings(body: unknown): number {
  if (!body || typeof body !== "object") return 0;
  const { floors, floorSpecs, drawingTypes } = body as {
    floors?: unknown;
    floorSpecs?: unknown;
    drawingTypes?: unknown;
  };

  const floorCount = Array.isArray(floorSpecs)
    ? floorSpecs.length
    : typeof floors === "number" && Number.isFinite(floors)
      ? floors
      : 1;
  const typeCount = Array.isArray(drawingTypes) ? drawingTypes.length : 1;

  return Math.max(0, floorCount) * Math.max(0, typeCount);
}

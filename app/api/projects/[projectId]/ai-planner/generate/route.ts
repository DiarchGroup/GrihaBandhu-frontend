import { PERMISSIONS } from "@/lib/permissions";
import { plannerPreferencesSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../_proxy";

type Params = { params: Promise<{ projectId: string }> };

// Generate is text-only now — the written plan, its rooms and the floor list. No
// images, so no image latency: the backend's only upstream call here is one
// bounded chat completion. The floor plans follow as separate requests to the
// sibling drawings route, one floor at a time, which is what took this route off
// the request-ceiling knife-edge it used to live on.
//
// This app deploys to Vercel, so maxDuration is a real ceiling (the platform
// kills the function and answers with its own opaque FUNCTION_INVOCATION_TIMEOUT)
// — it is simply no longer close.
export const maxDuration = 60;

// Must stay UNDER maxDuration, so a stall returns our own message rather than
// Vercel's 504.
const GENERATE_TIMEOUT_MS = (maxDuration - 10) * 1_000;

export async function POST(request: Request, { params }: Params) {
  const { projectId } = await params;

  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/generate`,
    plannerPreferencesSchema,
    { timeoutMs: GENERATE_TIMEOUT_MS }
  );
}

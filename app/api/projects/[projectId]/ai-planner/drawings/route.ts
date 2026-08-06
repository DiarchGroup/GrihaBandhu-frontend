import { PERMISSIONS } from "@/lib/permissions";
import { plannerDrawingSchema } from "@/lib/server/validation";
import { proxyProjectWrite } from "../../_proxy";

type Params = { params: Promise<{ projectId: string }> };

// One image, so this is a fraction of the planner's generate budget: the backend
// caps a single render at 90s. Still well under maxDuration so a stall returns
// our own message rather than Vercel's FUNCTION_INVOCATION_TIMEOUT.
export const maxDuration = 150;

const DRAWING_TIMEOUT_MS = (maxDuration - 20) * 1_000;

export async function POST(request: Request, { params }: Params) {
  const { projectId } = await params;

  return proxyProjectWrite(
    request,
    projectId,
    PERMISSIONS.projectView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/ai-planner/drawings`,
    plannerDrawingSchema,
    { timeoutMs: DRAWING_TIMEOUT_MS }
  );
}

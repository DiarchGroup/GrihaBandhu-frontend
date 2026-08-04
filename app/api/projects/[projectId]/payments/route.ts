import { PERMISSIONS } from "@/lib/permissions";
import { proxyProjectRead } from "../_proxy";

type Params = { params: Promise<{ projectId: string }> };

// Read-only. Payment triggering (payment:trigger_request) is deliberately not
// implemented — the backend permission is not finalized.
export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectRead(
    projectId,
    PERMISSIONS.paymentView,
    `/api/v1/projects/${encodeURIComponent(projectId)}/payments`
  );
}

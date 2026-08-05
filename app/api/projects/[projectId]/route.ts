import { proxyProjectRead } from "./_proxy";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  return proxyProjectRead(
    projectId,
    null, // No specific permission required just to read the project name
    `/api/v1/projects/${encodeURIComponent(projectId)}`
  );
}

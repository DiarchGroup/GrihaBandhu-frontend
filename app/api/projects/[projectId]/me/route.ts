import { NextResponse } from "next/server";
import { fetchProjectAccess } from "@/lib/server/project-access";

type Params = { params: Promise<{ projectId: string }> };

// The caller's effective permissions on this project. Needs no permission of
// its own — it is what tells the client which permissions it has.
export async function GET(_request: Request, { params }: Params) {
  const { projectId } = await params;
  const access = await fetchProjectAccess(projectId);

  if (!access.ok) {
    const status = access.failure === "unauthenticated" ? 401 : access.status || 403;
    return NextResponse.json({ error: access.failure }, { status });
  }

  return NextResponse.json(access.data);
}

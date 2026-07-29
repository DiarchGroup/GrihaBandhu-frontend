import { ok, handleApiError } from "@/lib/server/http";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { getProjectSummary } from "@/lib/server/repositories";

export async function GET() {
  try {
    return ok(await getProjectSummary(DEFAULT_PROJECT_ID));
  } catch (error) {
    return handleApiError(error);
  }
}

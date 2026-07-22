import { getAuthenticatedUser } from "@/lib/server/auth";
import { getDashboardFallback } from "@/lib/server/dashboard-fallback";
import { getProjectSummary, DEFAULT_PROJECT_ID } from "@/lib/server/repositories";
import { ok, handleApiError, isDatabaseUnavailableError } from "@/lib/server/http";

export async function GET() {
  const user = await getAuthenticatedUser();
  const projectId = user?.project_id || DEFAULT_PROJECT_ID;

  try {
    return ok(await getProjectSummary(projectId), {
      headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=60" },
    });
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return ok(getDashboardFallback(projectId, user?.name), {
        headers: {
          "Cache-Control": "no-store",
          "X-GrihaBandhu-Data-Source": "fallback",
        },
      });
    }
    return handleApiError(error);
  }
}

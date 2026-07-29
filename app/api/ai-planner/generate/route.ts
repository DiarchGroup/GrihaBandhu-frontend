import { generateHomePlan } from "@/lib/server/ai";
import { ok, handleApiError } from "@/lib/server/http";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { plannerPreferencesSchema } from "@/lib/server/validation";
import { getAuthenticatedUser } from "@/lib/server/auth";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    const projectId = user?.project_id || DEFAULT_PROJECT_ID;
    const input = plannerPreferencesSchema.parse(await request.json());
    return ok(await generateHomePlan(projectId, input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

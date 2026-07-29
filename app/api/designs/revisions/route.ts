import { ok, handleApiError } from "@/lib/server/http";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { createDesignRevision } from "@/lib/server/repositories";
import { designRevisionSchema } from "@/lib/server/validation";

export async function POST(request: Request) {
  try {
    const input = designRevisionSchema.parse(await request.json());
    return ok(await createDesignRevision(DEFAULT_PROJECT_ID, input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

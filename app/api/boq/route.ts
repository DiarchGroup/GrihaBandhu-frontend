import { boqPatchSchema } from "@/lib/server/validation";
import { ok, handleApiError } from "@/lib/server/http";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { getBoq, updateBoqLineQuantity } from "@/lib/server/repositories";

export async function GET() {
  try {
    return ok(await getBoq(DEFAULT_PROJECT_ID));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const input = boqPatchSchema.parse(await request.json());
    return ok(await updateBoqLineQuantity(DEFAULT_PROJECT_ID, input.id, input.quantity));
  } catch (error) {
    return handleApiError(error);
  }
}

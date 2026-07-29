import { ok, handleApiError } from "@/lib/server/http";
import { saveFranchiseApplication } from "@/lib/server/repositories";
import { franchiseSchema } from "@/lib/server/validation";

export async function POST(request: Request) {
  try {
    const input = franchiseSchema.parse(await request.json());
    return ok(await saveFranchiseApplication(input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

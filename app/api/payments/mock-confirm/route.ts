import { ok, handleApiError } from "@/lib/server/http";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { confirmMockPayment } from "@/lib/server/repositories";
import { paymentConfirmSchema } from "@/lib/server/validation";

export async function POST(request: Request) {
  try {
    const input = paymentConfirmSchema.parse(await request.json());
    return ok(await confirmMockPayment(DEFAULT_PROJECT_ID, input));
  } catch (error) {
    return handleApiError(error);
  }
}

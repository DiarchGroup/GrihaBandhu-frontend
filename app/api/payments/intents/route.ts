import { ok, handleApiError } from "@/lib/server/http";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";
import { createPaymentIntent } from "@/lib/server/repositories";
import { paymentIntentSchema } from "@/lib/server/validation";

export async function POST(request: Request) {
  try {
    const input = paymentIntentSchema.parse(await request.json());
    return ok(await createPaymentIntent(DEFAULT_PROJECT_ID, input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

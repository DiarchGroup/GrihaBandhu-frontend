import { ok, handleApiError } from "@/lib/server/http";
import { saveContactMessage } from "@/lib/server/repositories";
import { contactSchema } from "@/lib/server/validation";

export async function POST(request: Request) {
  try {
    const input = contactSchema.parse(await request.json());
    return ok(await saveContactMessage(input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

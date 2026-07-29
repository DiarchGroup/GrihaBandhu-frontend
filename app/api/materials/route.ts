import { ok, handleApiError } from "@/lib/server/http";
import { getMaterials } from "@/lib/server/repositories";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    return ok({ materials: await getMaterials(url.searchParams.get("category") ?? "all") });
  } catch (error) {
    return handleApiError(error);
  }
}

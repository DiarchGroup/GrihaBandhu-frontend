import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";

export const organizationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  state: z.string().nullable(),
});
export type OrganizationSettings = z.infer<typeof organizationSchema>;

export async function organizationSettings(
  state?: string,
): Promise<OrganizationSettings> {
  const response = await fetchWithSessionRetry("/api/v1/organizations/me", {
    method: state === undefined ? "GET" : "PATCH",
    credentials: "include",
    cache: "no-store",
    headers: { accept: "application/json", "content-type": "application/json" },
    ...(state === undefined
      ? {}
      : { body: JSON.stringify({ state: state.trim() }) }),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(body);
    const message = failure.success ? failure.data.message : undefined;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : (message ??
            `Couldn't ${state === undefined ? "load" : "save"} organization settings (${response.status}).`),
    );
  }
  const parsed = organizationSchema.safeParse(body);
  if (!parsed.success)
    throw new Error(
      "The server returned incomplete organization settings. Refresh to check the saved state.",
    );
  return parsed.data;
}

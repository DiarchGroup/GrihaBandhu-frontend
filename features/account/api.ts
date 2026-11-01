import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";
export const preferencesSchema = z.object({
  inAppNotifications: z.boolean(),
  analyticsEnabled: z.boolean(),
});
export const notificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  resource_path: z
    .string()
    .refine(
      (path) =>
        /^\/(?:documents|ai-planner|account-documents|account-planner)\?project=[A-Za-z0-9_%.-]+$/.test(
          path,
        ),
      "Unexpected notification destination",
    ),
  read_at: z.string().nullable(),
  created_at: z.string(),
});
export const inboxSchema = z.object({
  items: z.array(notificationSchema),
  unread: z.number().int().nonnegative(),
  nextBefore: z.string().nullable(),
});
export async function accountRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
) {
  const response = await fetchWithSessionRetry(`/api/v1/${path}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });
  const raw: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(raw);
    const message = parsed.success ? parsed.data.message : undefined;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : (message ?? `Account request failed (${response.status})`),
    );
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    throw new Error(
      "The server returned incomplete account data. Refresh to check saved changes.",
    );
  return parsed.data;
}

import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";
const date = z.string().datetime({ offset: true });
export const publishedPackageSchema = z.object({
  id: z.string().uuid(),
  groupId: z.string().uuid(),
  version: z.number().int().positive(),
  title: z.string(),
  description: z.string(),
  scopeText: z.string(),
  exclusionsText: z.string(),
  termsText: z.string(),
  priceInr: z.number().int().nonnegative().max(2147483647).nullable(),
  currency: z.literal("INR"),
  publishedAt: date,
});
export const operatorPackageSchema = publishedPackageSchema.extend({
  publishedAt: date.nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  revision: z.number().int().nonnegative(),
  approvalNote: z.string().nullable(),
  publishedBy: z.string().nullable(),
  createdBy: z.string(),
  createdAt: date,
  updatedAt: date,
});
export type PublishedPackage = z.infer<typeof publishedPackageSchema>;
export type OperatorPackage = z.infer<typeof operatorPackageSchema>;
export const packagePageSchema = <T extends z.ZodType>(schema: T) =>
  z.object({
    items: z.array(schema),
    nextCursor: z.string().uuid().nullable(),
  });
export async function packageRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
  method?: "POST" | "PATCH",
  publicRead = false,
): Promise<T> {
  const response = await (publicRead ? fetch : fetchWithSessionRetry)(
    `/api/v1/service-packages${path}`,
    {
      method: method ?? (body === undefined ? "GET" : "POST"),
      credentials: publicRead ? "omit" : "include",
      cache: "no-store",
      ...(body === undefined
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
    },
  );
  const raw: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(raw);
    throw new Error(
      error.success && error.data.message
        ? String(error.data.message)
        : `Package request failed (${response.status})`,
    );
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    throw new Error(
      "The server returned incomplete package data. Refresh to check saved work.",
    );
  return parsed.data;
}
export const priceLabel = (price: number | null) =>
  price === null
    ? "Quote required"
    : `Recorded price: ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price)}`;

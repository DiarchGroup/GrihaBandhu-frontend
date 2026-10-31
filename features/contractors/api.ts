import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";
export const availabilitySchema = z.enum([
  "UNKNOWN",
  "AVAILABLE",
  "UNAVAILABLE",
]);
export const publicContractorSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  trade: z.string(),
  city: z.string(),
  availability: availabilitySchema,
  status: z.enum(["ACTIVE", "INACTIVE"]),
  internalReview: z.enum(["NOT_REVIEWED", "REVIEWED"]),
  revision: z.number().int().positive(),
});
export const contractorSchema = publicContractorSchema.extend({
  contactDetails: z.string().nullable(),
  notes: z.string().nullable(),
  reviewNote: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export const contractorPlanSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string(),
  contractor: publicContractorSchema,
  status: z.enum(["PLANNED", "CANCELLED"]),
  revision: z.number().int().positive(),
  createdAt: z.string(),
  cancelledAt: z.string().nullable(),
  managementNotes: z.string().nullable().optional(),
  cancellationNote: z.string().nullable().optional(),
});
export const rosterPageSchema = z.object({
  items: z.array(contractorSchema),
  nextCursor: z.string().uuid().nullable(),
});
export const optionPageSchema = z.object({
  items: z.array(publicContractorSchema),
  nextCursor: z.string().uuid().nullable(),
});
export const planPageSchema = z.object({
  items: z.array(contractorPlanSchema),
  nextCursor: z.string().uuid().nullable(),
});
export type Contractor = z.infer<typeof contractorSchema>;
export type ContractorPlan = z.infer<typeof contractorPlanSchema>;
export function contractorPath(
  projectId: string,
  resource: "contractor-plans" | "contractor-options",
) {
  return `projects/${encodeURIComponent(projectId)}/${resource}`;
}
export function contractorPagePath(path: string, cursor?: string | null) {
  return cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path;
}
export async function contractorRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
) {
  const response = await fetchWithSessionRetry(`/api/v1/${path}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(data);
    const message = parsed.success ? parsed.data.message : undefined;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : (message ?? `Contractor request failed (${response.status})`),
    );
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new Error(
      "Contractor data could not be confirmed. Refresh saved records before retrying.",
    );
  return parsed.data;
}
export function contractorWrite<T>(
  path: string,
  schema: z.ZodType<T>,
  data: unknown,
  method: "POST" | "PATCH" = "POST",
) {
  return contractorRequest(path, schema, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}
export const availabilityLabel = (value: string) =>
  value === "AVAILABLE"
    ? "Self-reported available"
    : value === "UNAVAILABLE"
      ? "Self-reported unavailable"
      : "Availability unknown";

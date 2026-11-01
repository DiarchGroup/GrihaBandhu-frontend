import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";
export const documentSchema = z.object({
  isLatest: z.boolean().optional(),
  id: z.string().min(1),
  projectId: z.string().min(1),
  groupId: z.string(),
  version: z.number().int().positive(),
  supersedesId: z.string().nullable(),
  title: z.string(),
  filename: z.string(),
  contentType: z.enum(["application/pdf", "image/png", "image/jpeg"]),
  bytes: z.number().int().nonnegative(),
  status: z.enum(["Pending", "Approved", "Rejected"]),
  createdBy: z.string(),
  createdAt: z.string(),
  reviewNote: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  downloadPath: z.string(),
});
export const documentPageSchema = z.object({
  items: z.array(documentSchema.extend({ isLatest: z.boolean() })),
  total: z.number().int().nonnegative(),
  nextBefore: z.string().uuid().nullable(),
});
export type DocumentFilters = {
  search: string;
  status: string;
  groupId: string;
};
export function documentPageSuffix(
  filters: DocumentFilters,
  before?: string | null,
) {
  const query = new URLSearchParams({ limit: "20" });
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  if (filters.groupId) query.set("groupId", filters.groupId);
  if (before) query.set("before", before);
  return `?${query}`;
}
export type ProjectDocument = z.infer<typeof documentSchema>;
export async function documentRequest<T>(
  projectId: string,
  suffix: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
) {
  const res = await fetchWithSessionRetry(
    `/api/v1/projects/${encodeURIComponent(projectId)}/documents${suffix}`,
    { credentials: "include", cache: "no-store", ...init },
  );
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const error = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(body);
    const message = error.success ? error.data.message : undefined;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : (message ?? `Document request failed (${res.status})`),
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new Error(
      "The document response was incomplete. Refresh the library to check saved work.",
    );
  return parsed.data;
}
export function documentDownloadPath(projectId: string, row: ProjectDocument) {
  const expected = `/api/v1/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(row.id)}/file`;
  return row.projectId === projectId && row.downloadPath === expected
    ? expected
    : null;
}

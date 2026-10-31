import { z } from "zod";
import { fetchWithSessionRetry } from "@/lib/projects";

const date = z.string().datetime({ offset: true });
const assessment = z.object({
  siteAccess: z.string().optional(),
  measurements: z.string().optional(),
  observations: z.string().optional(),
});
export const consultationSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  status: z.enum(["REQUESTED", "SCHEDULED", "COMPLETED", "CANCELLED"]),
  requestedAt: date.nullable(),
  scheduledAt: date.nullable(),
  timezone: z.string(),
  durationMinutes: z.number().int().nullable(),
  mode: z.enum(["PHONE", "VIDEO", "SITE"]),
  location: z.string().nullable(),
  note: z.string(),
  attendance: z.enum(["PRESENT", "ABSENT", "NOT_RECORDED"]).nullable(),
  assessment: assessment.nullable(),
  revision: z.number().int().nonnegative(),
  createdBy: z.string(),
  updatedBy: z.string(),
  createdAt: date,
  updatedAt: date,
});
export type Consultation = z.infer<typeof consultationSchema>;
export const proposalSourceSchema = z.object({
  id: z.string(),
  estimateId: z.string(),
  snapshotVersion: z.number().int().positive(),
  grandTotalInr: z.number().int().nonnegative(),
  createdAt: date,
});
export type ProposalSource = z.infer<typeof proposalSourceSchema>;
export const proposalSchema = z.object({
  id: z.string().min(1),
  projectId: z.string(),
  groupId: z.string(),
  version: z.number().int().positive(),
  estimateVersionId: z.string(),
  title: z.string(),
  scopeText: z.string(),
  exclusionsText: z.string(),
  status: z.enum([
    "DRAFT",
    "PUBLISHED",
    "ACCEPTED",
    "CHANGES_REQUESTED",
    "DEFERRED",
    "WITHDRAWN",
  ]),
  decisionNote: z.string().nullable(),
  decidedBy: z.string().nullable(),
  decidedAt: date.nullable(),
  revision: z.number().int().nonnegative(),
  createdBy: z.string(),
  createdAt: date,
  updatedAt: date,
  estimate: z.object({
    id: z.string(),
    estimateId: z.string(),
    snapshotVersion: z.number().int().positive(),
    grandTotalInr: z.number().int().nonnegative(),
  }),
});
export type Proposal = z.infer<typeof proposalSchema>;
const qualification = z.object({
  budgetRange: z.string().optional(),
  experience: z.string().optional(),
  territory: z.string().optional(),
  operatorNotes: z.string().optional(),
});
export const franchiseReviewSchema = z.object({
  id: z.string(),
  applicationId: z.string(),
  name: z.string(),
  phone: z.string(),
  city: z.string().nullable(),
  submittedAt: z.string(),
  status: z.enum([
    "NEW",
    "REVIEWING",
    "INFORMATION_REQUIRED",
    "NOT_PROCEEDING",
  ]),
  revision: z.number().int().nonnegative(),
  note: z.string(),
  qualification: qualification.nullable(),
  reviewedBy: z.string().nullable(),
  updatedAt: date.nullable(),
});
export type FranchiseReview = z.infer<typeof franchiseReviewSchema>;
export const franchiseFunnelSchema = z.object({
  total: z.number().int().nonnegative(),
  statuses: z.object({
    NEW: z.number().int().nonnegative(),
    REVIEWING: z.number().int().nonnegative(),
    INFORMATION_REQUIRED: z.number().int().nonnegative(),
    NOT_PROCEEDING: z.number().int().nonnegative(),
  }),
});
const reviewSnapshot = z.object({
  status: z.string().optional(),
  revision: z.number().int().nonnegative().optional(),
  note: z.string().optional(),
  qualification: qualification.nullable().optional(),
});
export const franchiseHistorySchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      action: z.string(),
      actorUserId: z.string().nullable(),
      createdAt: date,
      before: reviewSnapshot.nullable(),
      after: reviewSnapshot.nullable(),
    }),
  ),
  nextCursor: z.string().min(1).nullable(),
});
export const applicationReceiptSchema = z.object({
  reference: z.string().min(1),
  status: z.literal("received"),
});
export const pageSchema = <T extends z.ZodType>(schema: T) =>
  z.object({
    items: z.array(schema),
    nextCursor: z.string().min(1).nullable(),
  });
export const consultationPageSchema = pageSchema(consultationSchema);
export const proposalPageSchema = pageSchema(proposalSchema);
export const sourcePageSchema = pageSchema(proposalSourceSchema);
export const franchisePageSchema = pageSchema(franchiseReviewSchema);
export function pagePath(path: string, cursor: string | null) {
  return cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path;
}
export function projectWorkflowPath(projectId: string, resource: string) {
  return `projects/${encodeURIComponent(projectId)}/workflows/${resource}`;
}
export async function workflowRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
  method: "POST" | "PATCH" = "POST",
): Promise<T> {
  const response = await fetchWithSessionRetry(`/api/v1/${path}`, {
    credentials: "include",
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          method,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const raw: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = z
      .object({
        message: z.union([z.string(), z.array(z.string())]).optional(),
      })
      .safeParse(raw);
    const message = error.success ? error.data.message : null;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : (message ?? `Workflow request failed (${response.status})`),
    );
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    throw new Error(
      "The workflow response was incomplete. Refresh to check saved work before repeating an action.",
    );
  return parsed.data;
}
export function dateTimeInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 16);
}
export function isoDate(value: string) {
  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00.000Z` : value,
  );
  if (!value || Number.isNaN(parsed.getTime()))
    throw new Error("Enter a valid date and time.");
  return parsed.toISOString();
}
export function displayDate(value: string | null, timezone?: string) {
  if (!value) return "Not recorded";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not recorded";
  try {
    return parsed.toLocaleString(
      undefined,
      timezone ? { timeZone: timezone } : undefined,
    );
  } catch {
    return parsed.toISOString();
  }
}
export function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}
export function canDecideProposal(access: {
  permissions: string[];
  project: { roles: Array<{ id: string }> };
}) {
  return (
    access.permissions.includes("estimate:approve") &&
    access.project.roles.some((role) => role.id === "role_client_homeowner")
  );
}

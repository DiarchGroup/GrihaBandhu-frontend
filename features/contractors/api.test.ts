import { beforeEach, expect, it, vi } from "vitest";
const fetcher = vi.hoisted(() => vi.fn());
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: fetcher }));
import {
  contractorPath,
  contractorPlanSchema,
  contractorRequest,
  rosterPageSchema,
} from "./api";
beforeEach(() => vi.resetAllMocks());
it("keeps private roster fields out of project-facing parsed records and rejects dispatch claims", () => {
  const contractor = {
    id: "8046d8ef-e594-4448-a43e-178260e26482",
    name: "Fixture",
    trade: "Masonry",
    city: "Fixture city",
    status: "ACTIVE",
    internalReview: "REVIEWED",
    revision: 1,
    availability: "UNKNOWN",
    contactDetails: "private",
  };
  const plan = {
    id: "52314f32-4e4a-4b61-a754-08741928e7f7",
    projectId: "p",
    contractor,
    status: "PLANNED",
    revision: 1,
    createdAt: "2026-10-31",
    cancelledAt: null,
  };
  expect(JSON.stringify(contractorPlanSchema.parse(plan))).not.toContain(
    "private",
  );
  expect(
    contractorPlanSchema.safeParse({ ...plan, status: "DISPATCHED" }).success,
  ).toBe(false);
  expect(contractorPath("project / id", "contractor-plans")).toBe(
    "projects/project%20%2F%20id/contractor-plans",
  );
});
it("does not confirm malformed or unavailable saves", async () => {
  fetcher
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ items: [] }), { status: 200 }),
    )
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Roster unavailable" }), {
        status: 503,
      }),
    );
  await expect(
    contractorRequest("contractors", rosterPageSchema),
  ).rejects.toThrow("could not be confirmed");
  await expect(
    contractorRequest("contractors", rosterPageSchema),
  ).rejects.toThrow("Roster unavailable");
});

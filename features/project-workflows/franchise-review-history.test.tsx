import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: mocks.fetch }));
import FranchiseReviewHistory from "./franchise-review-history";
let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}
async function open() {
  await act(async () => {
    const details = host.querySelector("details")!;
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
  });
  await settle();
}
beforeEach(async () => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <FranchiseReviewHistory
          applicationId="fixture"
          name="Fixture Applicant"
        />
      </QueryClientProvider>,
    );
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  client.clear();
});
it("loads private history only when opened and renders recorded notes without raw audit metadata", async () => {
  mocks.fetch.mockResolvedValue(
    new Response(
      JSON.stringify({
        items: [
          {
            id: "event-1",
            action: "franchise.internal_review",
            actorUserId: "fixture-reviewer",
            createdAt: "2026-10-31T10:00:00.000Z",
            before: {
              status: "NEW",
              revision: 0,
              note: "Earlier fixture note",
              qualification: null,
            },
            after: {
              status: "REVIEWING",
              revision: 1,
              note: "Current fixture note",
              qualification: {
                territory: "Fixture territory",
                secret: "not-rendered",
              },
              rawRequest: "not-rendered",
            },
          },
        ],
        nextCursor: null,
      }),
    ),
  );
  expect(mocks.fetch).not.toHaveBeenCalled();
  await open();
  expect(host.textContent).toContain("Earlier fixture note");
  expect(host.textContent).toContain("Current fixture note");
  expect(host.textContent).toContain("Fixture territory");
  expect(host.textContent).not.toContain("not-rendered");
  expect(host.textContent).toContain("Qualification remains unverified");
});
it("a failed history read does not claim there were no review changes", async () => {
  mocks.fetch.mockResolvedValue(
    new Response(JSON.stringify({ message: "History storage unavailable" }), {
      status: 503,
    }),
  );
  await open();
  expect(host.querySelector('[role="alert"]')).toHaveTextContent(
    "storage unavailable",
  );
  expect(host.textContent).not.toContain("No internal review changes");
});

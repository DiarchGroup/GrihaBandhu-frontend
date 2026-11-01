import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AccountScopeProvider } from "./account-scope";
import ErasureRequests from "./erasure-requests";
let host: HTMLDivElement;
let root: Root;
const row = (id: string, reason: string) => ({
  id,
  status: "WITHDRAWN",
  reason,
  revision: 1,
  createdAt: "2026-10-01T12:00:00Z",
  updatedAt: "2026-10-01T12:00:00Z",
  reviewedAt: null,
  reviewNote: null,
});
const page = (items: ReturnType<typeof row>[], nextBefore: string | null) => ({
  items,
  nextBefore,
  executionSupported: false,
  retainedRecordsMessage: "No records erased",
});
const firstId = "00000000-0000-4000-8000-000000000001";
const secondId = "00000000-0000-4000-8000-000000000002";
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
it("preserves loaded erasure history when an older page fails and retries that page", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify(
          page([row(firstId, "Previously loaded request")], firstId),
        ),
      ),
    )
    .mockRejectedValueOnce(new Error("fixture older-page failure"))
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify(page([row(secondId, "Recovered older request")], null)),
      ),
    );
  vi.stubGlobal("fetch", fetcher);
  await act(async () => {
    root.render(
      <AccountScopeProvider userId="owner">
        <ErasureRequests />
      </AccountScopeProvider>,
    );
  });
  await settle();
  expect(host.textContent).toContain("Previously loaded request");
  const button = (label: string) =>
    Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find(
      (value) => value.textContent === label,
    );
  await act(async () => {
    button("Load older erasure requests")!.click();
  });
  await settle();
  expect(host.textContent).toContain("Previously loaded request");
  expect(host.textContent).toContain("Previously loaded history is retained");
  expect(host.textContent).not.toContain(
    "No erasure requests have been recorded",
  );
  await act(async () => {
    button("Retry older erasure requests")!.click();
  });
  await settle();
  expect(host.textContent).toContain("Previously loaded request");
  expect(host.textContent).toContain("Recovered older request");
  expect(host.textContent).not.toContain("could not be loaded");
  expect(fetcher.mock.calls[2][0]).toBe(fetcher.mock.calls[1][0]);
});
it("does not turn an initial read failure into an empty history claim", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new Error("fixture unavailable")),
  );
  await act(async () => {
    root.render(
      <AccountScopeProvider userId="owner">
        <ErasureRequests />
      </AccountScopeProvider>,
    );
  });
  await settle();
  expect(host.textContent).toContain("fixture unavailable");
  expect(host.textContent).not.toContain(
    "No erasure requests have been recorded",
  );
});

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: mocks.fetch }));
import FranchiseApplication from "./franchise-application";
let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });
}
function setInput(label: string, value: string) {
  const field = Array.from(host.querySelectorAll("label"))
    .find((row) => row.textContent?.includes(label))
    ?.querySelector("input");
  if (!field) throw new Error(`Missing ${label}`);
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}
async function submit() {
  await act(async () => {
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await settle();
}
beforeEach(async () => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal("crypto", webcrypto);
  vi.resetAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <FranchiseApplication />
      </QueryClientProvider>,
    );
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  client.clear();
  vi.unstubAllGlobals();
});
it("retains details and the creation key across an unconfirmed retry, then confirms only a receipt", async () => {
  mocks.fetch
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Unavailable" }), { status: 503 }),
    )
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ reference: "franchise-fixture", status: "received" }),
      ),
    );
  await act(async () => {
    setInput("Your name", "Fixture Applicant");
    setInput("Contact phone", "+919876543210");
    setInput("City", "Fixture City");
  });
  await submit();
  expect(host.querySelector('[role="alert"]')).toHaveTextContent(
    "Your details are retained",
  );
  expect(host.querySelector('input[autocomplete="name"]')).toHaveValue(
    "Fixture Applicant",
  );
  const key = JSON.parse(mocks.fetch.mock.calls[0][1].body).idempotencyKey;
  await submit();
  expect(JSON.parse(mocks.fetch.mock.calls[1][1].body).idempotencyKey).toBe(
    key,
  );
  expect(host.querySelector('[role="status"]')).toHaveTextContent(
    "franchise-fixture",
  );
  expect(host.textContent).toContain("does not approve a franchise");
});
it("a successful HTTP response without a receipt never claims the application was saved", async () => {
  mocks.fetch.mockResolvedValue(
    new Response(JSON.stringify({ success: true })),
  );
  await act(async () => {
    setInput("Your name", "Fixture Applicant");
    setInput("Contact phone", "+919876543210");
  });
  await submit();
  expect(host.querySelector('[role="alert"]')).toHaveTextContent(
    "response was incomplete",
  );
  expect(host.textContent).not.toContain("Application received");
});

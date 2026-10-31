import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/lib/projects", () => ({ fetchWithSessionRetry: mocks.fetch }));
import PackageEditor from "./editor";
let root: Root;
let host: HTMLDivElement;
let client: QueryClient;
const row = {
  id: "72a283be-0771-45c4-8c9e-30ec358c332c",
  groupId: "72a283be-0771-45c4-8c9e-30ec358c332c",
  version: 1,
  title: "Fixture scope",
  description: "Fixture description",
  scopeText: "Fixture included scope",
  exclusionsText: "",
  termsText: "Fixture approved terms only",
  priceInr: null,
  currency: "INR",
  publishedAt: null,
  status: "DRAFT",
  revision: 0,
  approvalNote: null,
  publishedBy: null,
  createdBy: "fixture-operator",
  createdAt: "2026-10-31T00:00:00.000Z",
  updatedAt: "2026-10-31T00:00:00.000Z",
};
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });
}
function input(label: string, value: string) {
  const field = Array.from(
    host.querySelectorAll("form[aria-label='Create package draft'] label"),
  )
    .find((item) => item.textContent?.startsWith(label))
    ?.querySelector("input,textarea");
  if (!field) throw new Error(`Missing ${label}`);
  const proto =
    field instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}
beforeEach(async () => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  vi.stubGlobal("crypto", webcrypto);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  mocks.fetch.mockImplementation((_path: string, init?: RequestInit) =>
    Promise.resolve(
      new Response(
        JSON.stringify(
          init?.method === "POST"
            ? { message: "Synthetic save unavailable" }
            : { items: [row], nextCursor: null },
        ),
        { status: init?.method === "POST" ? 503 : 200 },
      ),
    ),
  );
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <PackageEditor />
      </QueryClientProvider>,
    );
  });
  await settle();
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  client.clear();
  vi.unstubAllGlobals();
});
it("never prechecks operator approval or enables publication by default", () => {
  const form = host.querySelector(
    `form[aria-label='Publish Fixture scope version 1']`,
  );
  expect(form?.querySelector("input[type='checkbox']")).not.toBeChecked();
  expect(form?.querySelector("button")).toBeDisabled();
  expect(form?.textContent).toContain(
    "does not start checkout or contact customers",
  );
});
it("retains an unconfirmed draft and its UUID across unchanged retries", async () => {
  await act(() => {
    input("Package title", "New fixture package");
    input("Package description", "Fixture description");
    input("Included scope", "Included fixture scope");
    input("Commercial terms", "Approved fixture terms are recorded separately");
  });
  const form = host.querySelector("form[aria-label='Create package draft']")!;
  const submit = async () => {
    await act(() => {
      form.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    await settle();
  };
  await submit();
  expect(form.querySelector('[role="alert"]')).toHaveTextContent(
    "Your edits are retained",
  );
  const first = mocks.fetch.mock.calls.find(
    (call) => call[1]?.method === "POST",
  );
  expect(first).toBeTruthy();
  const key = JSON.parse(first![1].body as string).requestKey;
  await submit();
  const posts = mocks.fetch.mock.calls.filter(
    (call) => call[1]?.method === "POST",
  );
  expect(JSON.parse(posts[1][1].body as string).requestKey).toBe(key);
});

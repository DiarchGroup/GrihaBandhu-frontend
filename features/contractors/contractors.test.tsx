import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { toProjectAccess } from "@/lib/permissions";
import { fetchProjectResource } from "@/lib/client/project-data";
import ProjectContractors from "./project-contractors";
import OrganizationRoster from "./organization-roster";
import { contractorRequest, contractorWrite } from "./api";
vi.mock("@/lib/client/project-data", () => ({
  fetchProjectResource: vi.fn(),
  isForbidden: () => false,
}));
vi.mock("./api", async (load) => ({
  ...(await load<typeof import("./api")>()),
  contractorRequest: vi.fn(),
  contractorWrite: vi.fn(),
}));
let host: HTMLDivElement;
let root: Root;
let client: QueryClient;
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  vi.mocked(contractorRequest).mockResolvedValue({
    items: [],
    nextCursor: null,
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  host.remove();
});
async function mount(node: React.ReactNode) {
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>{node}</QueryClientProvider>,
    ),
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
async function fill(field: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
it("renders project plans read-only for project viewers and states the operational limits", async () => {
  await mount(
    <ProjectAccessProvider
      projectId="p"
      access={toProjectAccess({ permissions: ["project:view"] })}
    >
      <ProjectContractors projectId="p" />
    </ProjectAccessProvider>,
  );
  expect(
    host.querySelector('form[aria-label="Record contractor plan"]'),
  ).toBeNull();
  expect(host.textContent).toContain("do not reserve, dispatch or confirm");
  expect(host.textContent).toContain("No contractor plans have been recorded");
  expect(
    vi
      .mocked(contractorRequest)
      .mock.calls.every((call) => !call[0].includes("contractor-options")),
  ).toBe(true);
});
it("rechecks a different target project rather than borrowing enclosing editor permissions", async () => {
  vi.mocked(fetchProjectResource).mockResolvedValue({ permissions: [] });
  await mount(
    <ProjectAccessProvider
      projectId="a"
      access={toProjectAccess({
        permissions: ["project:view", "project:edit"],
      })}
    >
      <ProjectContractors projectId="b" />
    </ProjectAccessProvider>,
  );
  expect(fetchProjectResource).toHaveBeenCalledWith("b", "me");
  expect(contractorRequest).not.toHaveBeenCalled();
});
it("retains failed roster edits and uses the same creation key when retrying unchanged input", async () => {
  vi.mocked(contractorWrite)
    .mockRejectedValueOnce(new Error("Save interrupted"))
    .mockResolvedValueOnce({});
  await mount(<OrganizationRoster />);
  const form = host.querySelector('form[aria-label="Add contractor record"]')!;
  const fields = Array.from(form.querySelectorAll("input"));
  await fill(fields[0], "Fixture mason");
  await fill(fields[1], "Masonry");
  await fill(fields[2], "Fixture city");
  await act(async () =>
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    ),
  );
  await vi.waitFor(async () => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(host.textContent).toContain("Your edits are retained");
  });
  expect(fields[0].value).toBe("Fixture mason");
  const firstKey = (
    vi.mocked(contractorWrite).mock.calls[0][2] as { requestKey: string }
  ).requestKey;
  await act(async () =>
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    ),
  );
  await vi.waitFor(() => expect(contractorWrite).toHaveBeenCalledTimes(2));
  expect(
    (vi.mocked(contractorWrite).mock.calls[1][2] as { requestKey: string })
      .requestKey,
  ).toBe(firstKey);
});

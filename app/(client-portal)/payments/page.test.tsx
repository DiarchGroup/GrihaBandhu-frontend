import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeAll, afterAll, expect, it, vi } from "vitest";
import PaymentsPage from "./page";

const { fetchPayments, can } = vi.hoisted(() => ({ fetchPayments: vi.fn(), can: vi.fn(() => true) }));
vi.mock("@/lib/client/project-access-context", () => ({ useProjectAccess: () => ({ projectId: "project-test", can }) }));
vi.mock("@/lib/client/project-data", () => ({ fetchProjectResource: fetchPayments, isForbidden: (v: unknown) => v === "forbidden" }));
vi.mock("@/components/dashboard/PermissionGate", () => ({ default: ({ children }: { children: React.ReactNode }) => can() ? children : null }));
vi.mock("@/components/dashboard/DemoRestrictedGate", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));

const actGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
beforeAll(() => { actGlobal.IS_REACT_ACT_ENVIRONMENT = true; });
afterAll(() => { actGlobal.IS_REACT_ACT_ENVIRONMENT = false; });

let root: Root;
let container: HTMLDivElement;
let client: QueryClient;
async function render() {
  container = document.createElement("div");
  document.body.appendChild(container);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  root = createRoot(container);
  await act(async () => {
    root.render(<QueryClientProvider client={client}><PaymentsPage /></QueryClientProvider>);
    await new Promise(resolve => setTimeout(resolve, 30));
  });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
}
afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove(); client?.clear(); vi.resetAllMocks(); can.mockReturnValue(true);
});
const summary = {
  scheduleTotal: 1007041, paidTotal: 1000000,
  milestones: [
    { id: "paid", label: "Floor", status: "Paid", amount_inr: 1000000, date_label: "21 October", certification_note: "Receipt confirmed by project team" },
    { id: "locked", label: "Estimate v1 approval", status: "Locked", amount_inr: 7041 },
  ],
};
it("restores cards and expandable real milestones without payment or certification claims", async () => {
  fetchPayments.mockResolvedValue(summary);
  await render();
  expect(fetchPayments).toHaveBeenCalledWith("project-test", "payments");
  expect(container.textContent).toContain("₹10,07,041");
  expect(container.textContent).toContain("₹7,041");
  expect(container.textContent).toContain("1/2 Settled");
  expect(container.textContent).toContain("Locked");
  expect(container.textContent).toContain("Online checkout is currently unavailable");
  expect(container.textContent).not.toMatch(/PCI DSS|RERA|Instant RTGS|Fraud Detection|Pay now|Steel prices/);
  const milestone = Array.from(container.querySelectorAll("button")).find(b => b.textContent?.includes("Floor"))!;
  expect(milestone).toHaveAttribute("aria-expanded", "false");
  await act(async () => milestone.click());
  expect(milestone).toHaveAttribute("aria-expanded", "true");
  expect(container.textContent).toContain("21 October");
  expect(container.textContent).toContain("Receipt confirmed by project team");
  await act(async () => milestone.click());
  expect(container.textContent).not.toContain("Receipt confirmed by project team");
});
it("shows loading, failure and retry without fabricating an empty schedule", async () => {
  fetchPayments.mockImplementation(() => new Promise(() => {}));
  await render();
  expect(container.querySelector('[role="status"]')).toHaveTextContent("Loading recorded payments");
  expect(container.textContent).not.toContain("No payment milestones");
  fetchPayments.mockRejectedValue(new Error("Unavailable"));
  await act(async () => { await client.cancelQueries(); await client.resetQueries(); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
  expect(container.querySelector('[role="alert"]')).toHaveTextContent("could not be loaded");
  fetchPayments.mockResolvedValue(summary);
  await act(async () => container.querySelector("button")!.click());
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
  expect(container.textContent).toContain("Floor");
});
it("renders zero totals and an empty schedule", async () => {
  fetchPayments.mockResolvedValue({ scheduleTotal: 0, paidTotal: 0, milestones: [] });
  await render();
  expect(container.textContent).toContain("₹0");
  expect(container.textContent).toContain("No payment milestones have been scheduled");
  expect(container.querySelector('[role="progressbar"]')).toBeNull();
});
it("rejects malformed financial data", async () => {
  fetchPayments.mockResolvedValue({ ...summary, milestones: [null] });
  await render();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent("could not be loaded");
  expect(container.textContent).not.toContain("₹10,07,041");
});
it("does not fetch or render without payment permission", async () => {
  can.mockReturnValue(false);
  await render();
  expect(fetchPayments).not.toHaveBeenCalled();
  expect(container.textContent).toBe("");
});
it("hides forbidden payment records", async () => {
  fetchPayments.mockResolvedValue("forbidden");
  await render();
  expect(container.textContent).not.toContain("Floor");
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

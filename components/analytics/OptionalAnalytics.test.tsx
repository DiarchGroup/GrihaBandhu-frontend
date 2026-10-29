import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import OptionalAnalytics from "./OptionalAnalytics";
vi.mock("next/script", () => ({
  default: ({ src }: { src?: string }) => (
    <span data-analytics-script={src ?? "config"} />
  ),
}));
let root: Root;
let host: HTMLDivElement;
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
it.each([false, true])(
  "loads scripts only after the persisted preference confirms %s",
  async (allowed) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({
              analyticsEnabled: allowed,
              inAppNotifications: true,
            }),
          ),
        ),
    );
    expect(host.querySelector("[data-analytics-script]")).toBeNull();
    await act(async () => {
      root.render(<OptionalAnalytics measurementId="G-FIXTURE" />);
    });
    expect(host.querySelectorAll("[data-analytics-script]")).toHaveLength(
      allowed ? 2 : 0,
    );
  },
);
it("a stale preference response cannot undo a confirmed opt-out", async () => {
  let resolve!: (response: Response) => void;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockReturnValue(
      new Promise<Response>((r) => {
        resolve = r;
      }),
    ),
  );
  await act(async () => {
    root.render(<OptionalAnalytics measurementId="G-FIXTURE" />);
  });
  await act(async () => {
    window.dispatchEvent(
      new CustomEvent("account-preferences-changed", {
        detail: { analyticsEnabled: false, inAppNotifications: true },
      }),
    );
    resolve(
      new Response(
        JSON.stringify({ analyticsEnabled: true, inAppNotifications: true }),
      ),
    );
  });
  expect(host.querySelector("[data-analytics-script]")).toBeNull();
});
it("keeps scripts disabled when preferences cannot be verified", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  await act(async () => {
    root.render(<OptionalAnalytics measurementId="G-FIXTURE" />);
  });
  expect(host.querySelector("[data-analytics-script]")).toBeNull();
});

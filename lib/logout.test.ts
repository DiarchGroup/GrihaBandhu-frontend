import { beforeEach, afterEach, expect, it, vi } from "vitest";
const tracker = vi.hoisted(() => ({
  endSession: vi.fn(),
  setTrackingEnabled: vi.fn(),
}));
vi.mock("@/lib/client/user-action", () => ({ userActionTracker: tracker }));
import { logout } from "./logout";
let replace: ReturnType<typeof vi.fn>;
let events: EventTarget;
beforeEach(() => {
  vi.resetAllMocks();
  replace = vi.fn();
  events = new EventTarget();
  vi.stubGlobal("window", {
    location: { origin: "http://localhost", replace },
    dispatchEvent: events.dispatchEvent.bind(events),
  });
  tracker.endSession.mockResolvedValue(undefined);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify({ url: null }))),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});
it("disables analytics immediately before waiting for logout network work", async () => {
  let finish!: () => void;
  tracker.endSession.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  const changed = vi.fn();
  events.addEventListener("account-preferences-changed", changed);
  const pending = logout();
  expect(changed).toHaveBeenCalledOnce();
  expect(
    (changed.mock.calls[0][0] as CustomEvent<{ analyticsEnabled: boolean }>)
      .detail.analyticsEnabled,
  ).toBe(false);
  expect(tracker.setTrackingEnabled).toHaveBeenCalledWith(false);
  expect(replace).not.toHaveBeenCalled();
  finish();
  await pending;
  expect(replace).toHaveBeenCalledWith("/?from=logout");
});
it("keeps optional tracking off and redirects even when logout confirmation fails", async () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new Error("private provider URL")),
  );
  await logout();
  expect(tracker.setTrackingEnabled).toHaveBeenCalledWith(false);
  expect(replace).toHaveBeenCalledOnce();
  expect(warning.mock.calls.flat().join(" ")).not.toContain("private provider");
  warning.mockRestore();
});

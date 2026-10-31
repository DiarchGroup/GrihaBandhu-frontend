import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const navigation = vi.hoisted(() => ({
  pathname: "/dashboard",
  push: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(),
}));
import NavlinksTourStack from "./NavlinksTourStack";
import { markCreatedViaDemoForm } from "@/lib/demo";

let root: Root | undefined;
let host: HTMLDivElement;
const cardIds = [
  "dashboard",
  "ai-planner",
  "designs",
  "boq",
  "materials",
  "live-monitor",
  "payments",
];
function serverMarkup(projectId?: string | null) {
  const browserWindow = window;
  vi.stubGlobal("window", undefined);
  try {
    return renderToString(<NavlinksTourStack projectId={projectId} />);
  } finally {
    vi.stubGlobal("window", browserWindow);
  }
}
async function mount(projectId?: string | null) {
  root = createRoot(host);
  await act(async () => {
    root!.render(<NavlinksTourStack projectId={projectId} />);
  });
}
beforeEach(() => {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (name) document.cookie = `${name}=; path=/; max-age=0`;
  }
  navigation.pathname = "/dashboard";
  navigation.push.mockClear();
  host = document.createElement("div");
  document.body.append(host);
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  host.remove();
  vi.unstubAllGlobals();
});

describe("NavlinksTourStack", () => {
  it("renders feature tour popups for an admin-generated project after mount", async () => {
    expect(serverMarkup("real-admin-proj-123")).toBe("");
    await mount("real-admin-proj-123");
    expect(
      host.querySelector('aside[aria-label="Navigation feature popups"]'),
    ).not.toBeNull();
    expect(host.textContent).toContain("Dashboard");
    expect(host.textContent).toContain("AI Planner");
  });
  it("renders only the three demo feature cards after mount", async () => {
    await mount("demo");
    expect(host.textContent).toContain("Dashboard");
    expect(host.textContent).toContain("AI Planner");
    expect(host.textContent).toContain("Designs");
    expect(host.textContent).not.toContain("BOQ Estimator");
    expect(host.textContent).not.toContain("Payments");
  });
  it.each(["", null, undefined])(
    "does not render a tour without a project (%s)",
    async (projectId) => {
      expect(serverMarkup(projectId)).toBe("");
      await mount(projectId);
      expect(host.textContent).toBe("");
    },
  );
  it("respects the browser demo-form marker after mount", async () => {
    markCreatedViaDemoForm("demo-form-123");
    expect(serverMarkup("demo-form-123")).toBe("");
    await mount("demo-form-123");
    expect(host.textContent).toContain("Dashboard");
    expect(host.textContent).toContain("Designs");
    expect(host.textContent).not.toContain("Payments");
  });
  it("retains all seven navigation feature cards for a regular project", async () => {
    await mount("admin-proj-999");
    for (const title of [
      "Dashboard",
      "AI Planner",
      "Designs",
      "BOQ Estimator",
      "Material Hub",
      "Live Monitor",
      "Payments",
    ])
      expect(host.textContent).toContain(title);
  });
  it.each(["localStorage", "sessionStorage", "cookie"] as const)(
    "hydrates persisted dismissal from %s without a server/client mismatch or tour flash",
    async (storage) => {
      navigation.pathname = "/analytics";
      const projectId = "proj-dismissed";
      for (const cardId of cardIds) {
        const key = `grihabandhu_nav_tour_step_v10_${projectId}_${cardId}`;
        if (storage === "cookie")
          document.cookie = `gb_tour_v10_${projectId}_${cardId}=1; path=/`;
        else window[storage].setItem(key, "true");
      }
      const html = serverMarkup(projectId);
      expect(html).toBe("");
      host.innerHTML = html;
      const recoverable = vi.fn();
      await act(async () => {
        root = hydrateRoot(host, <NavlinksTourStack projectId={projectId} />, {
          onRecoverableError: recoverable,
        });
      });
      expect(recoverable).not.toHaveBeenCalled();
      expect(
        host.querySelector('aside[aria-label="Navigation feature popups"]'),
      ).toBeNull();
    },
  );
  it("persists explicit dismissal and keeps the dismissed route hidden", async () => {
    await mount("project-active");
    await act(async () => {
      host
        .querySelector<HTMLButtonElement>('button[aria-label="Dismiss tour"]')!
        .click();
    });
    expect(host.querySelector("aside")).toBeNull();
    expect(
      localStorage.getItem(
        "grihabandhu_nav_tour_step_v10_project-active_dashboard",
      ),
    ).toBe("true");
  });
});

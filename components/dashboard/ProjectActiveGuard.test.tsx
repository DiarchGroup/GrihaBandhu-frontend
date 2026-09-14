import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import ProjectActiveGuard from "./ProjectActiveGuard";
import { markProjectDeleted } from "@/lib/demo";

describe("ProjectActiveGuard", () => {
  const originalLocation = window.location;
  let container: HTMLDivElement | null = null;
  let root: any = null;

  function mount(ui: React.ReactElement) {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(ui);
    });
  }

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    if (typeof document !== "undefined" && document.cookie) {
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0]?.trim();
        if (name) {
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
        }
      });
    }
    // Mock window.location.replace
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: {
        ...originalLocation,
        href: "http://localhost:3000/dashboard?project=p123",
        replace: vi.fn(),
      },
    });
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount();
      });
      root = null;
    }
    if (container) {
      container.remove();
      container = null;
    }
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: originalLocation,
    });
  });

  it("redirects immediately on mount if project is already marked deleted", () => {
    markProjectDeleted("p123");

    mount(<ProjectActiveGuard projectId="p123" />);

    expect(window.location.replace).toHaveBeenCalledWith("/?from=logo");
  });

  it("redirects when window receives grb_project_deleted custom event", () => {
    mount(<ProjectActiveGuard projectId="p123" />);

    expect(window.location.replace).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(
        new CustomEvent("grb_project_deleted", { detail: { projectId: "p123" } })
      );
    });

    expect(window.location.replace).toHaveBeenCalledWith("/?from=logo");
  });

  it("redirects when storage event indicates project deletion", () => {
    mount(<ProjectActiveGuard projectId="p123" />);

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "grb_deleted_project_p123",
          newValue: "true",
        })
      );
    });

    expect(window.location.replace).toHaveBeenCalledWith("/?from=logo");
  });

  it("does not redirect when a different project is deleted", () => {
    mount(<ProjectActiveGuard projectId="p123" />);

    act(() => {
      window.dispatchEvent(
        new CustomEvent("grb_project_deleted", { detail: { projectId: "other_project" } })
      );
    });

    expect(window.location.replace).not.toHaveBeenCalled();
  });
});

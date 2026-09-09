import { describe, expect, it, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import NavlinksTourStack from "./NavlinksTourStack";
import { markCreatedViaDemoForm } from "@/lib/demo";

describe("NavlinksTourStack", () => {
  it("renders feature tour stack popups for admin-generated projects when opened", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="real-admin-proj-123" />);
    expect(html).toContain("Navigation feature popups");
    expect(html).toContain("Dashboard");
    expect(html).toContain("AI Planner");
  });

  it("does not render when projectId is empty or not available", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="" />);
    expect(html).toBe("");
  });

  it("does not render when projectId is null", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId={null} />);
    expect(html).toBe("");
  });

  it("renders when project is created via demo form", () => {
    markCreatedViaDemoForm("demo-form-123");
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="demo-form-123" />);
    expect(html).toContain("Navigation feature popups");
    expect(html).toContain("Dashboard");
  });
});

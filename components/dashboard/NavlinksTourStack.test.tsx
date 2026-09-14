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

  it("renders feature tour popup for demo projects (projectId='demo') including Dashboard", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="demo" />);
    expect(html).toContain("Navigation feature popups");
    expect(html).toContain("Dashboard");
    expect(html).toContain("AI Planner");
    expect(html).toContain("Designs");
    expect(html).not.toContain("BOQ Estimator");
    expect(html).not.toContain("Payments");
  });

  it("does not render any navlink popup when no project is available (projectId is empty)", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="" />);
    expect(html).toBe("");
    expect(html).not.toContain("Navigation feature popups");
  });

  it("does not render any navlink popup when no project is available (projectId is null)", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId={null} />);
    expect(html).toBe("");
    expect(html).not.toContain("Navigation feature popups");
  });

  it("renders when project is created via demo form", () => {
    markCreatedViaDemoForm("demo-form-123");
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="demo-form-123" />);
    expect(html).toContain("Navigation feature popups");
    expect(html).toContain("Dashboard");
  });

  it("renders all 7 navigation feature cards for admin-generated projects", () => {
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="admin-proj-999" />);
    expect(html).toContain("Dashboard");
    expect(html).toContain("AI Planner");
    expect(html).toContain("Designs");
    expect(html).toContain("BOQ Estimator");
    expect(html).toContain("Material Hub");
    expect(html).toContain("Live Monitor");
    expect(html).toContain("Payments");
  });

  it("does not render when step is dismissed in storage or cookies", () => {
    localStorage.setItem("grihabandhu_nav_tour_step_v10_proj-dismissed_dashboard", "true");
    const html = renderToStaticMarkup(<NavlinksTourStack projectId="proj-dismissed" />);
    expect(html).toBe("");
  });
});

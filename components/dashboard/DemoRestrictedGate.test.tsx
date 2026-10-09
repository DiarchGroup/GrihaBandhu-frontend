import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import DemoRestrictedGate from "./DemoRestrictedGate";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { markAdminCreatedProject } from "@/lib/demo";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("project=project_test_123"),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/client/project-access-context", () => ({
  useOptionalProjectAccess: () => ({
    projectId: "project_test_123",
    can: () => true,
    access: { permissions: [] },
  }),
}));

describe("DemoRestrictedGate", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    localStorage.clear();
    sessionStorage.clear();
  });

  it("renders children without crashing when project is admin created", () => {
    markAdminCreatedProject("project_test_123", "Test Home");

    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <DemoRestrictedGate title="BOQ Estimator">
          <div data-testid="child-content">BOQ Content Loaded</div>
        </DemoRestrictedGate>
      </QueryClientProvider>
    );

    expect(html).toContain("BOQ Content Loaded");
    expect(html).not.toContain("Contact the administrator");
  });

  it("renders doubled width modal with left screenshot preview for Live Monitor demo", () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <DemoRestrictedGate title="Live Monitor" projectIdOverride="demo">
          <div>Hidden Child Content</div>
        </DemoRestrictedGate>
      </QueryClientProvider>
    );

    // Doubled width class on container
    expect(html).toContain("max-w-[960px]");
    // Left preview screenshot image for Live Monitor
    expect(html).toContain("/customer/preview-live-monitor.webp");
    expect(html).toContain("Live Monitor 24×7 Camera Surveillance");
    // Gate text & buttons
    expect(html).toContain("Live Monitor");
    expect(html).toContain("Explore AI planner");
    expect(html).toContain("Back to dashboard");
    // Admin contacts
    expect(html).toContain("Info@grihabandhu.com");
    expect(html).toContain("+91 8299 288 112");
  });

  it("renders Payments screenshot preview for Payments demo gate", () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <DemoRestrictedGate title="Payments" projectIdOverride="demo">
          <div>Hidden Child Content</div>
        </DemoRestrictedGate>
      </QueryClientProvider>
    );

    expect(html).toContain("/customer/preview-payments.webp");
    expect(html).toContain("Payments &amp; Escrow Billing Overview");
    expect(html).toContain("Payments");
  });

  it("renders Material Hub screenshot preview for Material Hub demo gate", () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <DemoRestrictedGate title="Material Hub" projectIdOverride="demo">
          <div>Hidden Child Content</div>
        </DemoRestrictedGate>
      </QueryClientProvider>
    );

    expect(html).toContain("/customer/preview-material-hub.webp");
    expect(html).toContain("Material Hub &amp; Procurement Logs");
    expect(html).toContain("Material Hub");
  });

  it("renders BOQ Estimator screenshot preview for BOQ demo gate", () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <DemoRestrictedGate title="BOQ Estimator" projectIdOverride="demo">
          <div>Hidden Child Content</div>
        </DemoRestrictedGate>
      </QueryClientProvider>
    );

    expect(html).toContain("/customer/preview-boq.webp");
    expect(html).toContain("BOQ Estimator &amp; Budget Breakdown");
    expect(html).toContain("BOQ Estimator");
  });

  it("renders page content immediately without locking when project is converted from demo to regular", () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <DemoRestrictedGate title="Live Monitor">
          <div data-testid="live-feed">Live Feed Stream Active</div>
        </DemoRestrictedGate>
      </QueryClientProvider>
    );

    // In this test environment, useOptionalProjectAccess returns access with project_test_123.
    // If not locked, it renders the real content
    expect(html).not.toContain("Contact the administrator to explore the full capabilities");
  });
});

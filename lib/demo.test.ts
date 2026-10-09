import { describe, expect, it, beforeEach } from "vitest";
import { isDemoProject, isCreatedViaDemoForm, markCreatedViaDemoForm, markAdminCreatedProject, markProjectDeleted, isProjectDeleted, isAdminCreatedProject } from "./demo";

describe("lib/demo", () => {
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
  });

  describe("isCreatedViaDemoForm", () => {
    it("returns false for regular or admin-created projects", () => {
      expect(isCreatedViaDemoForm("admin-created-proj-1")).toBe(false);
      expect(isCreatedViaDemoForm("proj-999")).toBe(false);
      expect(isCreatedViaDemoForm(null)).toBe(false);
      expect(isCreatedViaDemoForm("")).toBe(false);
    });

    it("returns true when project was marked via demo form", () => {
      markCreatedViaDemoForm("demo-proj-abc");
      expect(isCreatedViaDemoForm("demo-proj-abc")).toBe(true);
      // Other projects remain false
      expect(isCreatedViaDemoForm("admin-proj-xyz")).toBe(false);
    });

    it("returns false for arbitrary IDs like demo-admin unless explicitly marked by demo form", () => {
      expect(isCreatedViaDemoForm("demo-admin")).toBe(false);
      expect(isCreatedViaDemoForm("demo-test")).toBe(false);
    });
  });

  describe("isDemoProject", () => {
    it("returns false for admin-created project named 'demo-admin'", () => {
      markAdminCreatedProject("proj-test-1", "demo-admin");
      expect(
        isDemoProject("proj-test-1", {
          projectName: "demo-admin",
          organizationId: "org-1",
          customerName: "Test Customer",
        })
      ).toBe(false);
    });

    it("returns false for admin-created projects even if status is planning and days/progress are zero", () => {
      const adminProject = {
        id: "proj-real-admin-1",
        projectName: "Green Villa Patna",
        status: "in_planning",
        current_stage: "planning",
        progress_percent: 0,
        days_on_site: 0,
        total_budget_inr: 5000000,
        organizationId: "org-1",
      };

      expect(isDemoProject("proj-real-admin-1", adminProject)).toBe(false);
    });

    it("returns false for newly created admin projects with zero budget and zero progress", () => {
      const newAdminProject = {
        id: "proj-new-001",
        projectName: "Ranchi Residence",
        status: "draft",
        progress_percent: 0,
        days_on_site: 0,
        total_budget_inr: 0,
        organizationId: "org-1",
      };

      expect(isDemoProject("proj-new-001", newAdminProject)).toBe(false);
    });

    it("returns true when project was created via demo form", () => {
      markCreatedViaDemoForm("custom-demo-uuid");
      expect(isDemoProject("custom-demo-uuid")).toBe(true);
    });

    it("returns true for static seed demo project", () => {
      expect(isDemoProject("demo")).toBe(true);
      expect(isDemoProject("GRB-2026-0412")).toBe(true);
    });

    it("returns true when project payload explicitly specifies isDemo", () => {
      expect(isDemoProject("proj-1", { isDemo: true })).toBe(true);
      expect(isDemoProject("proj-2", { is_demo: true })).toBe(true);
    });

    it("returns false for seed demo project once unlocked", () => {
      expect(isDemoProject("GRB-2026-0412")).toBe(true);
      markAdminCreatedProject("GRB-2026-0412", "Seed Demo");
      expect(isDemoProject("GRB-2026-0412")).toBe(false);
    });

    it("honors project_type in raw API payloads and projectType in frontend objects", () => {
      expect(isDemoProject("proj-101", { project_type: "REGULAR", status: "In Progress" })).toBe(false);
      expect(isDemoProject("proj-102", { projectType: "REGULAR", status: "Planning" })).toBe(false);
      expect(isDemoProject("proj-103", { project_type: "DEMO", status: "In Progress" })).toBe(true);
      expect(isDemoProject("proj-104", { projectType: "DEMO", status: "Active" })).toBe(true);
    });

    it("returns false and purges demo form flags when a demo form project is converted to REGULAR", () => {
      markCreatedViaDemoForm("demo-converted-99");
      expect(isDemoProject("demo-converted-99")).toBe(true);

      expect(isDemoProject("demo-converted-99", { project_type: "REGULAR" })).toBe(false);
      expect(sessionStorage.getItem("grihabandhu_demo_form_project_demo-converted-99")).toBeNull();
      expect(localStorage.getItem("grihabandhu_demo_form_project_demo-converted-99")).toBeNull();
    });
  });

  describe("markProjectDeleted and isProjectDeleted", () => {
    it("marks project deleted in storage and cookies and clears admin indicators", () => {
      markAdminCreatedProject("del-proj-1", "House Patna");
      expect(isAdminCreatedProject("del-proj-1")).toBe(true);
      expect(isProjectDeleted("del-proj-1")).toBe(false);

      markProjectDeleted("del-proj-1");

      expect(isProjectDeleted("del-proj-1")).toBe(true);
      expect(isAdminCreatedProject("del-proj-1")).toBe(false);
      expect(localStorage.getItem("grihabandhu_admin_project_del-proj-1")).toBeNull();
      expect(localStorage.getItem("grb_details_filled_del-proj-1")).toBeNull();
    });

    it("returns false for non-deleted projects", () => {
      expect(isProjectDeleted("active-proj-2")).toBe(false);
      expect(isProjectDeleted("")).toBe(false);
      expect(isProjectDeleted(null)).toBe(false);
    });
  });
});

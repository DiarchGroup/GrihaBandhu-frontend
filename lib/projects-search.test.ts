import { describe, it, expect, beforeEach } from "vitest";
import {
  projectMatchesQuery,
  projectContactsCache,
  enrichProjects,
  type Project,
  type DirectoryUser,
} from "./projects";

describe("projectMatchesQuery", () => {
  const baseProject: Project = {
    id: "project_b9a0fbfa-3d95-4322-943a-ef73740abd56",
    name: "admin",
    organizationId: "org_1",
    customerName: "admin",
    location: "patna",
    status: "In Progress",
  };

  beforeEach(() => {
    projectContactsCache.clear();
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  it("matches by project name", () => {
    expect(projectMatchesQuery(baseProject, "admin")).toBe(true);
    expect(projectMatchesQuery(baseProject, "ADM")).toBe(true);
    expect(projectMatchesQuery(baseProject, "nonexistent")).toBe(false);
  });

  it("matches by customer name", () => {
    const project: Project = { ...baseProject, customerName: "Saumya Singh" };
    expect(projectMatchesQuery(project, "saumya")).toBe(true);
    expect(projectMatchesQuery(project, "SINGH")).toBe(true);
  });

  it("matches by direct clientEmail field", () => {
    const project: Project = {
      ...baseProject,
      clientEmail: "saumyasingh98982@gmail.com",
    };
    expect(projectMatchesQuery(project, "saumyasingh98982@gmail.com")).toBe(true);
    expect(projectMatchesQuery(project, "saumya")).toBe(true);
    expect(projectMatchesQuery(project, "gmail.com")).toBe(true);
  });

  it("matches by customer phone or client phone", () => {
    const project: Project = {
      ...baseProject,
      customerPhone: "+91 9876543210",
    };
    expect(projectMatchesQuery(project, "9876543210")).toBe(true);
    expect(projectMatchesQuery(project, "98765")).toBe(true);
  });

  it("matches by memberEmails array", () => {
    const project: Project = {
      ...baseProject,
      memberEmails: ["saumyasingh98982@gmail.com", "architect@grihabandhu.com"],
    };
    expect(projectMatchesQuery(project, "saumyasingh98982@gmail.com")).toBe(true);
    expect(projectMatchesQuery(project, "architect@grihabandhu.com")).toBe(true);
  });

  it("matches through projectContactsCache when project object has undefined clientEmail", () => {
    // p.clientEmail is undefined, but resolved in projectContactsCache
    projectContactsCache.set(baseProject.id, {
      clientEmail: "saumyasingh98982@gmail.com",
      memberEmails: ["saumyasingh98982@gmail.com"],
    });
    expect(projectMatchesQuery(baseProject, "saumyasingh98982@gmail.com")).toBe(true);
    expect(projectMatchesQuery(baseProject, "saumyasingh")).toBe(true);
  });

  it("matches through localStorage saved project email", () => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(
        `grb_admin_project_email_${baseProject.id}`,
        "saumyasingh98982@gmail.com"
      );
      expect(projectMatchesQuery(baseProject, "saumyasingh98982@gmail.com")).toBe(true);
    }
  });

  it("matches through org members list when customer name matches", () => {
    const orgMembers: DirectoryUser[] = [
      {
        id: "usr_1",
        name: "admin",
        email: "saumyasingh98982@gmail.com",
        phone: "+91 99999 88888",
      },
    ];
    // baseProject has customerName: "admin"
    expect(
      projectMatchesQuery(baseProject, "saumyasingh98982@gmail.com", orgMembers)
    ).toBe(true);
    expect(projectMatchesQuery(baseProject, "99999", orgMembers)).toBe(true);
  });
});

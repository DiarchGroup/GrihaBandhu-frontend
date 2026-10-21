import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { CUSTOMER_PORTAL_PERMISSIONS, EMPTY_PROJECT_ACCESS } from "@/lib/permissions";
import MilestonesTab from "./MilestonesTab";
import type { Milestone } from "./data";

describe("customer dashboard milestones", () => {
  it.each([
    { milestones: [] as Milestone[] },
    { milestones: [{ title: "Foundation work", date: "15 Nov 2026", status: "pending" }] as Milestone[] },
  ])(
    "shows milestones without a creation button ($milestones)",
    ({ milestones }) => {
      const html = renderToStaticMarkup(
        <ProjectAccessProvider projectId="project-customer" access={{ ...EMPTY_PROJECT_ACCESS, permissions: [...CUSTOMER_PORTAL_PERMISSIONS] }}>
          <MilestonesTab milestones={milestones} />
        </ProjectAccessProvider>,
      );
      expect(html).not.toContain("Add Milestone");
      expect(html).not.toContain("<button");
      expect(html).toContain(milestones.length ? "Foundation work" : "No milestones have been created for this project yet.");
    },
  );
});

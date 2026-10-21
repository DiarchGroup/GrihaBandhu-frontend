import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { EMPTY_PROJECT_ACCESS, PERMISSIONS } from "@/lib/permissions";
import OwnerDashboard from "./OwnerDashboard";

it("does not expose cached payment details after payment permission is removed", () => {
  const client = new QueryClient();
  client.setQueryData(["project-payments", "project-selected"], { dueMilestone: { label: "Private due stage", amountInr: 250000 } });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <ProjectAccessProvider projectId="project-selected" access={{ ...EMPTY_PROJECT_ACCESS, permissions: [PERMISSIONS.projectView] }}>
        <OwnerDashboard projectId="project-selected" project={{ projectName: "Test Villa", totalBudgetInr: 1000000, amountPaidInr: 250000 }} />
      </ProjectAccessProvider>
    </QueryClientProvider>,
  );
  expect(html).not.toContain("Private due stage");
  expect(html).not.toContain("₹2,50,000");
  client.clear();
});

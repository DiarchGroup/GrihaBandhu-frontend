import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { toProjectAccess } from "@/lib/permissions";
import { Gate, ProjectAccessProvider, useProjectAccess } from "./project-access-context";
import PermissionGate from "@/components/dashboard/PermissionGate";

// Server-rendered markup is enough to assert what a permission set does and
// does not put on the page; the repo has no client rendering library.
function renderWith(permissions: string[], ui: ReactNode): string {
  return renderToStaticMarkup(
    <ProjectAccessProvider projectId="p1" access={toProjectAccess({ permissions })}>
      {ui}
    </ProjectAccessProvider>
  );
}

describe("Gate", () => {
  it("renders children when the permission is present", () => {
    const html = renderWith(["project:edit"], <Gate permission="project:edit"><button>Edit Project</button></Gate>);
    expect(html).toContain("Edit Project");
  });

  it("renders nothing when the permission is absent", () => {
    const html = renderWith(["project:view"], <Gate permission="project:edit"><button>Edit Project</button></Gate>);
    expect(html).not.toContain("Edit Project");
    expect(html).not.toContain("<button");
  });

  it("hides a payment trigger regardless of other permissions held", () => {
    const html = renderWith(
      ["project:view", "payment:view", "dashboard:view", "boq:view", "project:edit"],
      <Gate permission="payment:trigger_request"><button>Pay Now</button></Gate>
    );
    expect(html).not.toContain("Pay Now");
  });

  it("uses the fallback when one is supplied", () => {
    const html = renderWith(
      [],
      <Gate permission="project:edit" fallback={<span>read only</span>}><button>Edit</button></Gate>
    );
    expect(html).toContain("read only");
    expect(html).not.toContain("Edit");
  });
});

describe("PermissionGate", () => {
  it("renders the page body with the permission", () => {
    const html = renderWith(
      ["boq:view"],
      <PermissionGate permission="boq:view" title="BOQ Estimator"><p>BOQ table</p></PermissionGate>
    );
    expect(html).toContain("BOQ table");
  });

  it("explains rather than crashing or blanking when the permission is missing", () => {
    const html = renderWith(
      ["project:view"],
      <PermissionGate permission="boq:view" title="BOQ Estimator"><p>BOQ table</p></PermissionGate>
    );
    expect(html).not.toContain("BOQ table");
    expect(html).toContain("BOQ Estimator");
    expect(html).toContain("isn’t available");
    expect(html).toContain("info@grihabandhu.com");
    expect(html).toContain("+91 8299 288 112");
  });

  it("renders page body for customer portal navlinks when project has unpopulated permissions", () => {
    const html = renderWith(
      [],
      <PermissionGate permission="drawing:view" title="AI Planner"><p>AI Planner workspace</p></PermissionGate>
    );
    expect(html).toContain("AI Planner workspace");
    expect(html).not.toContain("isn’t available");
  });

  it("renders page body for customer portal navlinks on admin-created projects", () => {
    const html = renderToStaticMarkup(
      <ProjectAccessProvider projectId="proj-admin-1" access={toProjectAccess({ permissions: [] })}>
        <PermissionGate permission="drawing:view" title="Designs"><p>Designs library</p></PermissionGate>
      </ProjectAccessProvider>
    );
    expect(html).toContain("Designs library");
    expect(html).not.toContain("isn’t available");
  });
});

describe("useProjectAccess", () => {
  function Probe() {
    const { projectId, can, canAll, canAny, roleLabels } = useProjectAccess();
    return (
      <span>
        {projectId}|{String(can("boq:view"))}|{String(canAll(["boq:view", "payment:view"]))}|
        {String(canAny(["boq:view", "payment:view"]))}|{roleLabels.join(",") || "none"}
      </span>
    );
  }

  it("exposes the project id and permission predicates", () => {
    const html = renderWith(["boq:view"], <Probe />);
    expect(html).toContain("p1");
    expect(html).toContain("true");
  });

  it("grants nothing from a role name alone", () => {
    const html = renderToStaticMarkup(
      <ProjectAccessProvider
        projectId="p1"
        access={toProjectAccess({
          project: { roles: [{ id: "r", name: "Contractor" }] },
          permissions: [],
        })}
      >
        <Probe />
      </ProjectAccessProvider>
    );
    expect(html).toContain("Contractor");
    expect(html).not.toContain("true");
  });

  it("throws outside a provider instead of guessing allow or deny", () => {
    expect(() => renderToStaticMarkup(<Probe />)).toThrow(/ProjectAccessProvider/);
  });

  it("exposes project and isDemo in useProjectAccess", () => {
    function DemoProbe() {
      const { project, isDemo } = useProjectAccess();
      return <span>demo:{String(isDemo)}|name:{String(project?.name)}</span>;
    }

    const html = renderToStaticMarkup(
      <ProjectAccessProvider
        projectId="reg-1"
        access={toProjectAccess({ permissions: ["boq:view"] })}
        project={{ name: "Sunrise Villa", project_type: "REGULAR" }}
      >
        <DemoProbe />
      </ProjectAccessProvider>
    );

    expect(html).toContain("demo:false");
    expect(html).toContain("name:Sunrise Villa");
  });
});

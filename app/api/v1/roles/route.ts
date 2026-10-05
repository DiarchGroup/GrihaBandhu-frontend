import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export type RoleDefinition = {
  id: string;
  label: string;
  description: string;
  permissions: string[];
};

export const ALL_ROLES: RoleDefinition[] = [
  {
    id: "role_platform_admin",
    label: "Platform Admin",
    description: "System-wide super administrator with unrestricted access across all tenant organizations.",
    permissions: [
      "platform:manage",
      "organization:manage",
      "user:manage",
      "project:view",
      "project:edit",
      "project:delete",
      "dashboard:view",
    ],
  },
  {
    id: "role_organization_admin",
    label: "Organization Admin",
    description: "Organization administrator managing company projects, financial operations, and team members.",
    permissions: [
      "project:view",
      "project:edit",
      "project:delete",
      "user:manage",
      "dashboard:view",
      "camera:view",
      "boq:view",
      "boq:create_estimate",
      "estimate:generate",
      "estimate:approve",
      "drawing:view",
      "drawing:upload_revision",
      "payment:view",
      "payment:trigger_request",
      "payment:mark_paid",
      "payment_milestone:manage",
      "milestone:edit",
      "log:create",
      "document:approve",
    ],
  },
  {
    id: "role_project_manager",
    label: "Project Manager",
    description: "Lead manager managing overall project execution, site operations, schedules, and team assignments.",
    permissions: [
      "project:view",
      "project:edit",
      "user:manage",
      "dashboard:view",
      "camera:view",
      "boq:view",
      "boq:create_estimate",
      "estimate:generate",
      "estimate:approve",
      "drawing:view",
      "drawing:upload_revision",
      "payment:view",
      "payment:trigger_request",
      "payment_milestone:manage",
      "milestone:edit",
      "log:create",
      "document:approve",
    ],
  },
  {
    id: "role_site_supervisor",
    label: "Site Supervisor",
    description: "On-site lead managing physical daily construction logs, site monitoring, and progress milestones.",
    permissions: [
      "project:view",
      "dashboard:view",
      "camera:view",
      "milestone:edit",
      "log:create",
      "drawing:view",
    ],
  },
  {
    id: "role_architect_designer",
    label: "Architect/Designer",
    description: "Creative lead uploading structural blueprints, elevation designs, and architectural revision files.",
    permissions: [
      "project:view",
      "dashboard:view",
      "drawing:view",
      "drawing:upload_revision",
      "boq:view",
      "document:approve",
    ],
  },
  {
    id: "role_engineer_consultant",
    label: "Engineer/Consultant",
    description: "Technical consultant reviewing BOQ estimations, structural safety compliance, and site inspection sign-offs.",
    permissions: [
      "project:view",
      "dashboard:view",
      "boq:view",
      "boq:create_estimate",
      "estimate:approve",
      "drawing:view",
      "document:approve",
    ],
  },
  {
    id: "role_finance_user",
    label: "Finance User",
    description: "Financial administrator handling payment disbursements, escrow tracking, and invoice validation.",
    permissions: [
      "project:view",
      "dashboard:view",
      "boq:view",
      "payment:view",
      "payment:trigger_request",
      "payment:mark_paid",
      "payment_milestone:manage",
    ],
  },
  {
    id: "customer",
    label: "Customer / Homeowner",
    description: "Project owner viewing live site cameras, approving BOQ estimates, and tracking project completion.",
    permissions: [
      "project:view",
      "dashboard:view",
      "camera:view",
      "drawing:view",
      "boq:view",
      "estimate:approve",
      "payment:view",
      "document:approve",
    ],
  },
];

export async function GET() {
  return NextResponse.json({
    success: true,
    total: ALL_ROLES.length,
    roles: ALL_ROLES,
  });
}

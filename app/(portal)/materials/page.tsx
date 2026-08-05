import { Suspense } from "react";

import { MaterialHub } from "@/features/boq-estimator/components/material-hub";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";

// Gated on project:view — the baseline every project member holds. A caller with
// no project gets EMPTY_PROJECT_ACCESS, so this renders the "isn't available"
// screen instead of a catalog scoped to nothing.
export default function MaterialsPage() {
  return (
    <PermissionGate permission={PERMISSIONS.projectView} title="Material Hub">
      <div className="space-y-6">
        <Suspense fallback={<div className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">Loading material filters...</div>}>
          <MaterialHub />
        </Suspense>
      </div>
    </PermissionGate>
  );
}

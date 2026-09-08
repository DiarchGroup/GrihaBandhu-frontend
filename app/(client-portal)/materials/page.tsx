import { Suspense } from "react";

import { MaterialHub } from "@/features/boq-estimator/components/material-hub";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";

// Gated on project:view — the baseline every project member holds. A caller with
// no project gets EMPTY_PROJECT_ACCESS, so this renders the "isn't available"
// screen instead of a catalog scoped to nothing.
export default function MaterialsPage() {
  return (
    <PermissionGate permission={PERMISSIONS.projectView} title="Material Hub">
      <DemoRestrictedGate title="Material Hub">
        {/* Fallback carries the dark surface and the layout's gutter cancel, so
            the first paint doesn't flash a light box at a different width. */}
        <Suspense fallback={<div className="-mx-4 -mt-6 -mb-12 flex-1 sm:-mx-8 bg-black p-4 md:p-8 text-sm text-white/60">Loading material filters...</div>}>
          <MaterialHub />
        </Suspense>
      </DemoRestrictedGate>
    </PermissionGate>
  );
}

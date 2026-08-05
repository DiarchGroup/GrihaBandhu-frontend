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
      <div className="flex-1 flex flex-col overflow-hidden bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 font-sans text-[#0D0B0E] animate-fadeIn rounded-[24px] border border-black/[0.04] shadow-sm">
        <Suspense fallback={<div className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">Loading material filters...</div>}>
          <MaterialHub />
        </Suspense>
      </div>
    </PermissionGate>
  );
}

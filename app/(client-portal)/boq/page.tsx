import { Suspense } from "react";
import { BoqPanel } from "@/features/boq-estimator/components/boq-panel";
import { Loader2 } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";

export default function BoqPage() {
  return (
    <PermissionGate permission={PERMISSIONS.boqView} title="BOQ Estimator">
      <DemoRestrictedGate title="BOQ Estimator">
        <div className="-mx-4 -mt-6 -mb-12 min-h-screen sm:-mx-8 bg-black p-3 sm:p-5 md:p-8 space-y-8 sm:space-y-12 font-sans text-white selection:bg-[#C9A24D] selection:text-black animate-fadeIn select-none relative z-0">

          <Suspense fallback={
            <div className="flex h-[40vh] items-center justify-center bg-transparent">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="size-6 animate-spin text-[#C9A24D]" />
                <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing BOQ estimator...</span>
              </div>
            </div>
          }>
            <BoqPanel />
          </Suspense>

        </div>
      </DemoRestrictedGate>
    </PermissionGate>
  );
}

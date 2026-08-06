import { Suspense } from "react";
import { BoqPanel } from "@/features/boq-estimator/components/boq-panel";
import { Loader2 } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";

export default function BoqPage() {
  return (
    <PermissionGate permission={PERMISSIONS.boqView} title="BOQ Estimator">
      <div className="flex-1 flex flex-col overflow-hidden bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

        <Suspense fallback={
          <div className="flex h-[40vh] items-center justify-center bg-transparent">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="size-6 animate-spin text-[#2B123C]" />
              <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing BOQ estimator...</span>
            </div>
          </div>
        }>
          <BoqPanel />
        </Suspense>

      </div>
    </PermissionGate>
  );
}

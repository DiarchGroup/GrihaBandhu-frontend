import { Suspense } from "react";
import { PlannerShell } from "@/features/ai-planner/components/planner-shell";
import { Loader2 } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";

// Gated on project:view — the baseline every project member holds. A caller with
// no project gets EMPTY_PROJECT_ACCESS, so this renders the "isn't available"
// screen instead of a planner with nothing to plan against.
export default function AiPlannerPage() {
  return (
    <PermissionGate permission={PERMISSIONS.projectView} title="AI Planner">
      <div className="flex-1 flex flex-col bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

        <Suspense fallback={
          <div className="flex h-[40vh] items-center justify-center bg-transparent">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="size-6 animate-spin text-[#2B123C]" />
              <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing AI workspace...</span>
            </div>
          </div>
        }>
          <PlannerShell />
        </Suspense>

      </div>
    </PermissionGate>
  );
}

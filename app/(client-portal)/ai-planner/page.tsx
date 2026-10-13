import { Suspense } from "react";
import { PlannerShell } from "@/features/ai-planner/components/planner-shell";
import { Loader2 } from "lucide-react";
import PermissionGate from "@/components/dashboard/PermissionGate";
import { PERMISSIONS } from "@/lib/permissions";

export default function AiPlannerPage() {
  return (
    <PermissionGate permission={PERMISSIONS.drawingView} title="AI Planner">
      {/* Negative margins cancel the portal layout's gutter so the planner runs
          full-bleed under the navbar. No horizontal padding here - the shell
          owns its own gutters so the header rule spans the full width. */}
      <div className="-mx-4 -mt-6 -mb-12 sm:-mx-8 bg-black font-sans text-white selection:bg-[#C9A24D] selection:text-black animate-fadeIn select-none relative z-0">

        {/* Full width and fixed height so the workspace fills the viewport exactly,
            forcing the inner panels to handle their own scrolling. */}
        <div className="w-full flex flex-col h-[calc(100vh-4rem)] overflow-hidden">

        <Suspense fallback={
          <div className="flex h-[40vh] items-center justify-center bg-transparent">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="size-6 animate-spin text-[#C9A24D]" />
              <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing AI workspace...</span>
            </div>
          </div>
        }>
          <PlannerShell />
        </Suspense>

        </div>
      </div>
    </PermissionGate>
  );
}

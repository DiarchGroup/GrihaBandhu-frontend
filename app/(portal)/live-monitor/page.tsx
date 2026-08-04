import { Suspense } from "react";
import { CameraMatrix } from "@/features/live-monitor/components/camera-matrix";
import { Loader2 } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";

export default function LiveMonitorPage() {
  return (
    <PermissionGate permission={PERMISSIONS.cameraView} title="Live Monitor">
    <div className="min-h-screen bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans pb-16 text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

      <Suspense fallback={
        <div className="flex h-[40vh] items-center justify-center bg-transparent">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-6 animate-spin text-[#2B123C]" />
            <span className="text-[10px] text-zinc-400 font-extrabold uppercase tracking-widest font-mono">Syncing surveillance feeds...</span>
          </div>
        </div>
      }>
        <CameraMatrix />
      </Suspense>

    </div>
    </PermissionGate>
  );
}

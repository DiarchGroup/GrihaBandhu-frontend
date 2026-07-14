import { BoqPanel } from "@/features/boq-estimator/components/boq-panel";

export default function BoqPage() {
  return (
    <div className="space-y-5 sm:space-y-6 font-sans pb-8 sm:pb-12 text-[#111111] animate-fadeIn">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
           <h1 className="font-sans text-[20px] sm:text-[29px] lg:text-[30px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none uppercase">
                BOQ Estimator
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed max-w-xl">
            Live estimates, custom allocations, and project tax reports based on active parameters.
          </p>
        </div>
        <div className="font-mono text-[10px] sm:text-[11px] text-[#6B7280] tracking-wide shrink-0">
          Last updated: Today, 11:45 AM · Ref: GRB-2026-0412
        </div>
      </div>
      <BoqPanel />
    </div>
  );
}

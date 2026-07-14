import { PlannerShell } from "@/features/ai-planner/components/planner-shell";

export default function AiPlannerPage() {
  return (
    <div className="space-y-5 sm:space-y-6 font-sans pb-8 sm:pb-12 text-[#111111] animate-fadeIn">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[32px] font-extrabold tracking-[-0.03em] text-[#111111] leading-none">
            AI Planner
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
            Answer simple lifestyle questions to generate a custom concept and room layout.
          </p>
        </div>

     
      </div>

      <PlannerShell />
    </div>
  );
}

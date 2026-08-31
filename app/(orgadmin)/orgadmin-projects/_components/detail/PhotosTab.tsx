import { Camera } from "lucide-react";
import { TabSection } from "./shared";

// Placeholder until a real endpoint exists; previously a hardcoded list.
export default function PhotosTab() {
  return (
    <TabSection title="Photos submitted by Site Team" icon={<Camera className="size-4" strokeWidth={1.75} />}>
      <div className="flex flex-col items-center justify-center gap-3 px-5 pb-12 pt-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-white/[0.05] text-[#C9A24D] ring-1 ring-white/[0.08]">
          <Camera className="size-5" strokeWidth={1.75} />
        </span>
        <p className="text-[14px] font-semibold text-white/70">Coming soon</p>
        <p className="max-w-sm text-[12.5px] leading-relaxed text-white/45">
          Site photos submitted by the team will appear here once photo uploads are available.
        </p>
      </div>
    </TabSection>
  );
}

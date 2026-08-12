"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

// Advanced by elapsed time, and worded as what the system is doing. There is no
// real progress signal from the backend for this step — no stream, no callback —
// so a percentage would be fabricated.
//
// This covers the WRITTEN plan only, which is one chat call and lands in seconds.
// The floor plans are drawn afterwards, one request per floor, and report real
// progress ("2 of 3 done") because each completion is an actual event.
const STAGES = [
  { after: 0, label: "Drafting the layout" },
  { after: 6, label: "Sizing and placing rooms" },
  { after: 14, label: "Checking Vastu orientation" },
];

export function GenerateProgress({ onStopWaiting }: { onStopWaiting: () => void }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const stage = [...STAGES].reverse().find((s) => seconds >= s.after) ?? STAGES[0];

  return (
    <div className="bg-[#121214] rounded-[28px] border border-[#C9923B]/45 p-10 flex flex-col items-center gap-4 animate-fadeIn">
      <Loader2 className="size-6 animate-spin text-[#C9A24D]" />

      <div className="text-center">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-white/45 font-mono">
          {stage.label}
        </p>
        <p className="mt-2 text-[22px] font-mono tabular-nums text-[#C9A24D]">
          {formatElapsed(seconds)}
        </p>
        <p className="mt-1 text-[12.5px] text-white/50">
          Then each floor is drawn separately, about a minute apiece.
        </p>
      </div>

      <div className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-white/[0.07]">
        <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#C9923B] to-[#E3C077] animate-pulse" />
      </div>

      <button
        type="button"
        onClick={onStopWaiting}
        className="text-[12px] font-semibold text-white/40 hover:text-white transition-colors cursor-pointer"
      >
        Stop waiting
      </button>
    </div>
  );
}

function formatElapsed(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

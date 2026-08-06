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
    <div className="bg-white rounded-[28px] border border-[#ECE6DD] shadow-sm p-10 flex flex-col items-center gap-4 animate-fadeIn">
      <Loader2 className="size-6 animate-spin text-[#2B123C]" />

      <div className="text-center">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 font-mono">
          {stage.label}
        </p>
        <p className="mt-2 text-[22px] font-mono tabular-nums text-[#111827]">
          {formatElapsed(seconds)}
        </p>
        <p className="mt-1 text-[12.5px] text-zinc-500">
          Then each floor is drawn separately, about a minute apiece.
        </p>
      </div>

      <div className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#2B0A45] to-[#4C1D95] animate-pulse" />
      </div>

      <button
        type="button"
        onClick={onStopWaiting}
        className="text-[12px] font-semibold text-zinc-400 hover:text-zinc-700 transition-colors"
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

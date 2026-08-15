"use client";

import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  { after: 0, label: "Analyzing plot proportions" },
  { after: 3, label: "Optimizing room placement" },
  { after: 7, label: "Checking circulation" },
  { after: 11, label: "Evaluating Vastu" },
  { after: 15, label: "Preparing cost estimate" },
];

export function GenerateProgress({ onStopWaiting }: { onStopWaiting: () => void }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto bg-[#121214]/60 backdrop-blur-md rounded-[32px] border border-white/10 p-12 flex flex-col items-center animate-fadeIn shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
      <div className="inline-flex items-center justify-center size-12 rounded-full bg-[#C9A24D]/10 border border-[#C9A24D]/20 text-[#C9A24D] mb-6 shadow-[0_0_20px_rgba(201,162,77,0.15)]">
        <Sparkles className="size-5" />
      </div>
      
      <h3 className="font-[Canela,serif] text-2xl sm:text-3xl text-white mb-8">Designing your home...</h3>

      <div className="w-full flex flex-col gap-4 mb-10">
        {STAGES.map((stage, index) => {
          const isDone = seconds >= stage.after && (index === STAGES.length - 1 || seconds >= STAGES[index + 1].after);
          const isActive = seconds >= stage.after && !isDone;
          const isFuture = seconds < stage.after;

          return (
            <div key={index} className="flex items-center justify-between group">
              <span className={cn(
                "text-[14px] font-mono tracking-wide transition-colors duration-500",
                isDone ? "text-white/40" : isActive ? "text-[#C9A24D]" : "text-white/20"
              )}>
                {stage.label}
              </span>
              
              <div className="flex items-center justify-center size-6">
                {isDone ? (
                  <Check className="size-4 text-[#C9A24D] animate-fadeIn" strokeWidth={3} />
                ) : isActive ? (
                  <span className="size-2 rounded-full bg-[#C9A24D] animate-pulse" />
                ) : (
                  <span className="size-1.5 rounded-full bg-white/10" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onStopWaiting}
        className="text-[13px] font-medium text-white/30 hover:text-white transition-colors cursor-pointer"
      >
        Cancel generation
      </button>
    </div>
  );
}

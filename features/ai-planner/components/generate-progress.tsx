"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export function GenerateProgress({ onStopWaiting }: { onStopWaiting: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 rounded-[32px] border border-white/10 bg-[#121214]/60 p-6 text-center sm:p-12">
    <Loader2 aria-hidden="true" className="size-8 animate-spin text-[#C9A24D]" />
    <h3 className="text-2xl font-semibold text-white">Waiting for your home plan</h3>
    <p role="status" className="text-sm text-white/70">The generation request is in progress. Detailed progress isn't available.</p>
    <p className="text-sm tabular-nums text-white/50">Waiting for {seconds} seconds</p>
    <p className="text-sm text-white/65">Stopping your wait doesn't cancel the backend work. You can check for the saved plan afterward.</p>
    <button type="button" onClick={onStopWaiting} className="rounded-full border border-white/20 px-5 py-2 text-sm text-white hover:bg-white/10">Stop waiting</button>
  </div>;
}

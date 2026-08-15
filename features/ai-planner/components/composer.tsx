"use client";

import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

// Free-text questions only. No paperclip and no mic: there is no upload endpoint
// and no speech-to-text, and a control that does nothing is a lie in the UI.
export function Composer({
  disabled,
  placeholder,
  onSend,
}: {
  disabled: boolean;
  placeholder: string;
  onSend: (text: string) => void;
}) {
  const [value, setValue] = useState("");

  function submit() {
    const text = value.trim();
    if (!text || disabled) return;
    setValue("");
    onSend(text);
  }

  return (
    <div className="shrink-0 px-6 pb-6 pt-2 bg-gradient-to-t from-[#0B0B0C] via-[#0B0B0C] to-transparent relative z-10">
      <div className="bg-[#111112]/90 backdrop-blur-xl border border-white/[0.08] p-1.5 rounded-[18px] flex items-center gap-2 focus-within:border-[#C9A24D]/50 focus-within:bg-[#161618] transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.5)] group">
        <div className="pl-3 pr-1 text-[#C9A24D]/50 group-focus-within:text-[#C9A24D] transition-colors">
          <Sparkles className="size-4" />
        </div>
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent border-none focus:outline-none text-[13px] font-medium text-white placeholder:text-white/30 disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className={cn(
            "size-8 rounded-[12px] flex items-center justify-center transition-all shrink-0 shadow-sm",
            value.trim() && !disabled
              ? "bg-[#C9A24D] text-black hover:bg-[#D4A34A] hover:-translate-y-[1px] cursor-pointer"
              : "bg-white/[0.03] text-white/20 cursor-not-allowed"
          )}
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

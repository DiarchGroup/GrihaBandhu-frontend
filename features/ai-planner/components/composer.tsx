"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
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
    <div className="shrink-0 px-6 pb-5 pt-2">
      <div className="bg-[#121214] border border-[#C9923B]/60 p-1.5 rounded-[22px] flex items-center gap-2 focus-within:border-[#C9923B] transition-all">
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent border-none focus:outline-none text-[14px] font-medium text-white placeholder:text-white/35 px-3 disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className={cn(
            "size-9 rounded-full flex items-center justify-center transition-all shrink-0 shadow-sm",
            value.trim() && !disabled
              ? "bg-gradient-to-b from-[#E3C077] to-[#C9923B] text-black hover:scale-105 cursor-pointer"
              : "bg-[#18181A] text-white/25 cursor-not-allowed"
          )}
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

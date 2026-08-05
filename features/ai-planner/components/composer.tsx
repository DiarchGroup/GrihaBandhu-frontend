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
    <div className="shrink-0 p-4 pt-0">
      <div className="ai-glass p-1.5 rounded-[22px] shadow-[0_16px_32px_-12px_rgba(0,0,0,0.12)] flex items-center gap-2 focus-within:ring-2 focus-within:ring-[#2B0A45]/20 transition-all">
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent border-none focus:outline-none text-[14px] font-medium text-[#111827] placeholder:text-zinc-400 px-3 disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className={cn(
            "size-9 rounded-full flex items-center justify-center transition-all shrink-0 shadow-sm",
            value.trim() && !disabled
              ? "bg-[#2B0A45] text-white hover:scale-105"
              : "bg-zinc-100 text-zinc-400 cursor-not-allowed"
          )}
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

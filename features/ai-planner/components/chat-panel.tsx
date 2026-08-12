"use client";

import { useEffect, useRef } from "react";
import { Pencil, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlannerMessage } from "../lib/planner-machine";
import type { PlannerFieldId } from "../lib/planner-steps";

export function ChatPanel({
  messages,
  isReplying,
  onEdit,
}: {
  messages: PlannerMessage[];
  isReplying: boolean;
  onEdit: (field: PlannerFieldId) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  // block: "nearest" so this scrolls the chat column only — the default would
  // also drag the portal's scrollable <main>.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isReplying]);

  return (
    // No overflow of its own — the parent rail is the scroll container, so the
    // transcript, the step's replies and the actions scroll as one column.
    <div className="p-6 space-y-5">
      {messages.map((message) => {
        const isUser = message.sender === "user";
        return (
          <div
            key={message.id}
            className={cn(
              // items-end so the avatar sits level with the bubble's last line
              // rather than its top edge.
              "flex items-end gap-3 max-w-[92%] animate-fadeIn",
              isUser && "ml-auto flex-row-reverse"
            )}
          >
            <div className="size-8 shrink-0 rounded-full bg-[#1E1A12] border border-[#C9923B]/50 flex items-center justify-center">
              <Sparkles className="size-4 text-[#C9A24D]" />
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <div
                className={cn(
                  // LLM replies contain newlines and markdown, and there is no
                  // markdown renderer here — preserved line breaks are the
                  // honest render. Never dangerouslySetInnerHTML.
                  "p-3.5 rounded-[18px] text-[13.5px] leading-relaxed shadow-sm whitespace-pre-line break-words",
                  isUser
                    ? "bg-[#1E1A12] border border-[#C9923B]/45 text-white rounded-tr-none"
                    : message.kind === "system"
                      ? "bg-[#141414] border border-zinc-800 text-white/40 rounded-tl-none italic"
                      : "bg-[#18181A] border border-zinc-800/80 text-white/85 rounded-tl-none"
                )}
              >
                {message.text}
              </div>

              {message.stepId && (
                <button
                  type="button"
                  onClick={() => onEdit(message.stepId!)}
                  className="self-end flex items-center gap-1 text-[11px] font-semibold text-white/40 hover:text-[#C9A24D] transition-colors cursor-pointer"
                >
                  <Pencil className="size-3" />
                  Change
                </button>
              )}
            </div>
          </div>
        );
      })}

      {isReplying && (
        <div className="flex items-end gap-3 animate-fadeIn">
          <div className="size-8 shrink-0 rounded-full bg-[#1E1A12] border border-[#C9923B]/50 flex items-center justify-center">
            <Sparkles className="size-4 text-[#C9A24D]" />
          </div>
          <div className="p-3.5 rounded-[18px] rounded-tl-none bg-[#18181A] border border-zinc-800/80 flex items-center gap-1.5">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="size-1.5 rounded-full bg-white/40 animate-pulse"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}

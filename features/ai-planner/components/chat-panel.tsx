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
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      {messages.map((message) => {
        const isUser = message.sender === "user";
        return (
          <div
            key={message.id}
            className={cn(
              "flex gap-3 max-w-[92%] animate-fadeIn",
              isUser && "ml-auto flex-row-reverse"
            )}
          >
            {!isUser && (
              <div className="size-8 shrink-0 rounded-full bg-[#2B0A45] flex items-center justify-center shadow-md">
                <Sparkles className="size-4 text-white" />
              </div>
            )}

            <div className="flex flex-col gap-1 min-w-0">
              <div
                className={cn(
                  // LLM replies contain newlines and markdown, and there is no
                  // markdown renderer here — preserved line breaks are the
                  // honest render. Never dangerouslySetInnerHTML.
                  "p-3.5 rounded-[18px] text-[13.5px] leading-relaxed shadow-sm whitespace-pre-line break-words",
                  isUser
                    ? "bg-[#111827] text-white rounded-tr-none"
                    : message.kind === "system"
                      ? "bg-[#F4F1EA] border border-[#ECE6DD] text-[#6B7280] rounded-tl-none italic"
                      : "bg-white border border-[#ECE6DD] text-[#374151] rounded-tl-none"
                )}
              >
                {message.text}
              </div>

              {message.stepId && (
                <button
                  type="button"
                  onClick={() => onEdit(message.stepId!)}
                  className="self-end flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-[#2B0A45] transition-colors"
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
        <div className="flex gap-3 animate-fadeIn">
          <div className="size-8 shrink-0 rounded-full bg-[#2B0A45] flex items-center justify-center shadow-md">
            <Sparkles className="size-4 text-white" />
          </div>
          <div className="p-3.5 rounded-[18px] rounded-tl-none bg-white border border-[#ECE6DD] flex items-center gap-1.5">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="size-1.5 rounded-full bg-zinc-300 animate-pulse"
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

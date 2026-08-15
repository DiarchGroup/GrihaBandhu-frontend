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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isReplying]);

  return (
    <div className="p-6 space-y-6">
      {messages.map((message) => {
        const isUser = message.sender === "user";
        return (
          <div
            key={message.id}
            className={cn(
              "flex items-end gap-3 max-w-[92%] animate-fadeInUp",
              isUser && "ml-auto flex-row-reverse"
            )}
          >
            {/* Elegant minimal avatar */}
            <div className={cn(
              "size-8 shrink-0 rounded-full flex items-center justify-center border",
              isUser 
                ? "bg-transparent border-white/10 text-white/50" 
                : "bg-gradient-to-br from-[#1E1A12] to-[#0A0A0B] border-[#C9A24D]/30 shadow-[0_0_15px_rgba(201,162,77,0.1)]"
            )}>
              {isUser ? (
                <div className="size-full rounded-full bg-white/5" />
              ) : (
                <span className="font-[Canela,serif] text-[14px] font-bold text-[#C9A24D] leading-none mb-[2px]">AI</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5 min-w-0">
              <div
                className={cn(
                  "p-4 rounded-2xl text-[13.5px] leading-relaxed shadow-sm whitespace-pre-line break-words",
                  isUser
                    ? "bg-[#111112] border border-white/5 text-white/90 rounded-br-sm"
                    : message.kind === "system"
                      ? "bg-transparent border border-white/5 text-white/40 italic rounded-bl-sm"
                      : "bg-gradient-to-b from-[#161618] to-[#0d0d0f] border border-[#C9A24D]/10 text-[#F4F0E8] rounded-bl-sm shadow-[0_4px_20px_rgba(0,0,0,0.3)]"
                )}
              >
                {message.text}
              </div>

              {message.stepId && (
                <button
                  type="button"
                  onClick={() => onEdit(message.stepId!)}
                  className="self-end flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/30 hover:text-[#C9A24D] transition-colors cursor-pointer mt-0.5"
                >
                  <Pencil className="size-3" />
                  Edit
                </button>
              )}
            </div>
          </div>
        );
      })}

      {isReplying && (
        <div className="flex items-end gap-3 animate-fadeInUp">
          <div className="size-8 shrink-0 rounded-full bg-gradient-to-br from-[#1E1A12] to-[#0A0A0B] border border-[#C9A24D]/30 shadow-[0_0_15px_rgba(201,162,77,0.1)] flex items-center justify-center">
            <span className="font-[Canela,serif] text-[14px] font-bold text-[#C9A24D] animate-pulse leading-none mb-[2px]">AI</span>
          </div>
          <div className="p-4 rounded-2xl rounded-bl-sm bg-gradient-to-b from-[#161618] to-[#0d0d0f] border border-[#C9A24D]/10 flex items-center gap-1.5 h-[52px]">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="size-1.5 rounded-full bg-[#C9A24D]/50 animate-pulse"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>
        </div>
      )}

      <div ref={endRef} className="h-2" />
    </div>
  );
}

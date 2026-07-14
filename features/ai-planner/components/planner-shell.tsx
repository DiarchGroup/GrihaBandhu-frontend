"use client";

import { useMutation } from "@tanstack/react-query";
import { Bot, RefreshCw, Send, ArrowRight, ChevronDown, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Select } from "@/components/ui/select";

type Message = {
  id: string;
  sender: "user" | "bot";
  text: string;
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? "Request failed");
  }
  return response.json();
}

const bhkOptions = ["2 BHK", "3 BHK", "4 BHK", "5 BHK+"];
const kitchenOptions = ["Modular - open", "Traditional", "Semi-open"];
const specialOptions = ["Pooja room", "Study room", "Home office", "Guest room", "Servant quarter", "Gym", "Home theatre", "Kids play zone"];
const featureOptions = ["Solar panels", "EV charging", "Rainwater harvesting", "Smart home / IoT", "Swimming pool", "Terrace garden"];
const vastuOptions = ["Yes - full Vastu", "Partial - main entrance only", "No"];

// Chip button used across all option groups.
function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3.5 py-2 text-[12.5px] font-semibold transition-all cursor-pointer",
        active
          ? "border-[#0B7A4B] bg-[#0B7A4B]/8 text-[#0B7A4B]"
          : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#0B7A4B]/40 hover:text-[#0B7A4B]"
      )}
    >
      {label}
    </button>
  );
}

// Multi-select dropdown (mobile) — button shows count, opens a checklist panel.
function MultiSelect({ options, selected, onToggle, placeholder }: { options: string[]; selected: string[]; onToggle: (v: string) => void; placeholder: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const label = selected.length ? `${selected.length} selected` : placeholder;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-left text-[13px] text-[#111111] outline-none focus:border-[#0B7A4B] transition-all shadow-sm"
      >
        <span className={cn("truncate", !selected.length && "text-[#9CA3AF]")}>{label}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-[#6B7280] transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="absolute z-50 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-[#E5E7EB] bg-white py-1 shadow-lg">
          {options.map((opt) => {
            const isSel = selected.includes(opt);
            return (
              <li
                key={opt}
                onClick={() => onToggle(opt)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-[13px] transition-colors",
                  isSel ? "bg-[#0B7A4B]/8 text-[#0B7A4B]" : "text-[#374151] hover:bg-[#FAFAF8]"
                )}
              >
                <span className="truncate">{opt}</span>
                {isSel && <Check className="size-4 shrink-0 text-[#0B7A4B]" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function PlannerShell() {
  const [bhk, setBhk] = useState("3 BHK");
  const [kitchen, setKitchen] = useState("Modular - open");
  const [specials, setSpecials] = useState<string[]>(["Pooja room", "Home office", "Gym"]);
  const [features, setFeatures] = useState<string[]>(["Solar panels", "EV charging"]);
  const [vastu, setVastu] = useState("Yes - full Vastu");
  const [plotSize, setPlotSize] = useState("");
  const [budget, setBudget] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      sender: "bot",
      text: "Hello! I'm your GrihaBandhu AI planner. Select your preferences on the left and hit Generate AI home plan. I'll create a custom home concept for your plot.",
    },
  ]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const generateMutation = useMutation({
    mutationFn: () =>
      postJson<{
        sessionId: string;
        result: { summary: string; rooms: Array<{ name: string; size: string }>; extraInfo: string; estimatedCost: string; vastuScore: string; nextStep: string };
      }>("/api/ai-planner/generate", { bhk, kitchen, specials, features, vastu, plotSize, budget }),
    onSuccess: ({ sessionId: nextSessionId, result }) => {
      setSessionId(nextSessionId);
      const roomsText = result.rooms?.length
        ? "\n\nRoom layout:\n" + result.rooms.map((r) => `• ${r.name} — ${r.size}`).join("\n")
        : "";
      setMessages((prev) => [
        ...prev,
        {
          id: `gen-${Date.now()}`,
          sender: "bot",
          text: `${result.summary}${roomsText}\n\n${result.extraInfo} Estimated cost: ${result.estimatedCost}. Vastu score: ${result.vastuScore}. ${result.nextStep}`,
        },
      ]);
    },
    onError: (error) => {
      setMessages((prev) => [
        ...prev,
        { id: `gen-err-${Date.now()}`, sender: "bot", text: error instanceof Error ? error.message : "AI planner failed. Please try again." },
      ]);
    },
  });

  const chatMutation = useMutation({
    mutationFn: (message: string) => postJson<{ sessionId: string; reply: string }>("/api/ai-planner/chat", { sessionId, message }),
    onSuccess: ({ sessionId: nextSessionId, reply }) => {
      setSessionId(nextSessionId);
      setMessages((prev) => [...prev, { id: `bot-${Date.now()}`, sender: "bot", text: reply }]);
    },
    onError: (error) => {
      setMessages((prev) => [
        ...prev,
        { id: `bot-err-${Date.now()}`, sender: "bot", text: error instanceof Error ? error.message : "AI chat failed. Please try again." },
      ]);
    },
  });

  const isThinking = generateMutation.isPending || chatMutation.isPending;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const toggle = (value: string, list: string[], setList: (v: string[]) => void) => {
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSend = () => {
    const text = chatInput.trim();
    if (!text || isThinking) return;
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: "user", text }]);
    setChatInput("");
    chatMutation.mutate(text);
  };

  return (
    <section className="grid gap-4 sm:gap-5 lg:grid-cols-2 text-[#111111] items-start">

      {/* LEFT: Preference form */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
          <h2 className="font-sans text-base sm:text-lg font-bold text-[#111111]">Tell us about your home</h2>
          <span className="text-[11px] font-semibold text-[#0B7A4B] bg-[#0B7A4B]/8 px-2.5 py-1 rounded-full whitespace-nowrap">Step 1 of 2</span>
        </div>

        <div className="space-y-5 pt-5">
          {/* Bedrooms */}
          <div>
            <label className="block text-[12px] font-semibold text-[#6B7280] mb-2.5">How many bedrooms?</label>
            <div className="sm:hidden">
              <Select
                options={bhkOptions.map((o) => ({ value: o, label: o }))}
                value={bhk}
                onChange={setBhk}
                aria-label="Bedrooms"
                buttonClassName="rounded-xl border-[#E5E7EB] text-[13px] text-[#111111] shadow-sm focus:border-[#0B7A4B] focus:ring-[#0B7A4B]/10"
              />
            </div>
            <div className="hidden sm:flex flex-wrap gap-2">
              {bhkOptions.map((o) => (
                <Chip key={o} label={o} active={bhk === o} onClick={() => setBhk(o)} />
              ))}
            </div>
          </div>

          {/* Kitchen */}
          <div>
            <label className="block text-[12px] font-semibold text-[#6B7280] mb-2.5">Kitchen preference</label>
            <div className="sm:hidden">
              <Select
                options={kitchenOptions.map((o) => ({ value: o, label: o }))}
                value={kitchen}
                onChange={setKitchen}
                aria-label="Kitchen preference"
                buttonClassName="rounded-xl border-[#E5E7EB] text-[13px] text-[#111111] shadow-sm focus:border-[#0B7A4B] focus:ring-[#0B7A4B]/10"
              />
            </div>
            <div className="hidden sm:flex flex-wrap gap-2">
              {kitchenOptions.map((o) => (
                <Chip key={o} label={o} active={kitchen === o} onClick={() => setKitchen(o)} />
              ))}
            </div>
          </div>

          {/* Special rooms */}
          <div>
            <label className="block text-[12px] font-semibold text-[#6B7280] mb-2.5">Special rooms needed</label>
            <div className="sm:hidden">
              <MultiSelect options={specialOptions} selected={specials} onToggle={(o) => toggle(o, specials, setSpecials)} placeholder="Select special rooms" />
            </div>
            <div className="hidden sm:flex flex-wrap gap-2">
              {specialOptions.map((o) => (
                <Chip key={o} label={o} active={specials.includes(o)} onClick={() => toggle(o, specials, setSpecials)} />
              ))}
            </div>
          </div>

          {/* Future-ready features */}
          <div>
            <label className="block text-[12px] font-semibold text-[#6B7280] mb-2.5">Future-ready features</label>
            <div className="sm:hidden">
              <MultiSelect options={featureOptions} selected={features} onToggle={(o) => toggle(o, features, setFeatures)} placeholder="Select features" />
            </div>
            <div className="hidden sm:flex flex-wrap gap-2">
              {featureOptions.map((o) => (
                <Chip key={o} label={o} active={features.includes(o)} onClick={() => toggle(o, features, setFeatures)} />
              ))}
            </div>
          </div>

          {/* Vastu */}
          <div>
            <label className="block text-[12px] font-semibold text-[#6B7280] mb-2.5">Vastu Shastra compliance</label>
            <div className="sm:hidden">
              <Select
                options={vastuOptions.map((o) => ({ value: o, label: o }))}
                value={vastu}
                onChange={setVastu}
                aria-label="Vastu compliance"
                buttonClassName="rounded-xl border-[#E5E7EB] text-[13px] text-[#111111] shadow-sm focus:border-[#0B7A4B] focus:ring-[#0B7A4B]/10"
              />
            </div>
            <div className="hidden sm:flex flex-wrap gap-2">
              {vastuOptions.map((o) => (
                <Chip key={o} label={o} active={vastu === o} onClick={() => setVastu(o)} />
              ))}
            </div>
          </div>

          {/* Plot size + budget */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-semibold text-[#6B7280] mb-2">Plot size (sqft)</label>
              <input
                type="number"
                value={plotSize}
                onChange={(e) => setPlotSize(e.target.value)}
                placeholder="Enter plot size"
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#0B7A4B] transition-all placeholder-[#9CA3AF] shadow-sm"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#6B7280] mb-2">Approximate budget (INR)</label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Enter budget"
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#0B7A4B] transition-all placeholder-[#9CA3AF] shadow-sm"
              />
            </div>
          </div>

          {/* Next step */}
          <div className="flex justify-end pt-2">
            <button
              onClick={() => generateMutation.mutate()}
              disabled={isThinking}
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#0B3B25] hover:bg-[#0d472c] text-white text-[13px] font-bold px-6 py-3 transition-colors cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
            >
              {generateMutation.isPending ? (
                <><RefreshCw className="size-4 animate-spin" /> Generating...</>
              ) : (
                <>Next Step <ArrowRight className="size-4" /></>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: AI design assistant */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg shadow-sm flex flex-col lg:sticky lg:top-4 h-[520px] sm:h-[600px] lg:h-[calc(100vh-140px)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 sm:px-6 py-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center bg-[#0B7A4B]/10 border border-[#0B7A4B]/15 rounded-lg text-[#0B7A4B]">
              <Bot className="size-4" />
            </span>
            <h3 className="text-sm font-bold text-[#111111]">AI design assistant</h3>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#22C55E]/10 text-[#0B7A4B] border border-[#22C55E]/20 rounded-full text-[9px] font-bold uppercase font-mono">
            <span className="size-1.5 bg-[#22C55E] rounded-full animate-pulse" /> Live
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
          {messages.map((m) => (
            <div key={m.id} className={cn("flex", m.sender === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed whitespace-pre-line",
                  m.sender === "user"
                    ? "bg-[#0B3B25] text-white rounded-br-sm"
                    : "bg-[#0B7A4B]/8 text-[#374151] rounded-bl-sm"
                )}
              >
                {m.text}
              </div>
            </div>
          ))}
          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-[#0B7A4B]/8 text-[#6B7280] rounded-2xl rounded-bl-sm px-4 py-3 text-[13px] inline-flex items-center gap-2">
                <RefreshCw className="size-3.5 animate-spin" /> Thinking...
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-[#E5E7EB] px-4 sm:px-6 py-4 shrink-0">
          <div className="group flex items-center gap-2 rounded-sm border border-[#E5E7EB] bg-[#FAFAF8] pl-5 pr-2 py-1.5 shadow-sm transition-all focus-within:border-[#0B7A4B] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0B7A4B]/10">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }}
              placeholder="Ask anything – room sizes, Vastu, budget tips..."
              className="flex-1 min-w-0 bg-transparent text-[13px] text-[#111111] outline-none placeholder-[#9CA3AF]"
            />
            <button
              onClick={handleSend}
              disabled={isThinking || !chatInput.trim()}
              className="grid size-9 place-items-center rounded-full bg-[#0B7A4B] hover:bg-[#0a6b42] text-white transition-all cursor-pointer shrink-0 shadow-sm hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
              type="button"
              aria-label="Send message"
            >
              <Send className="size-4 -translate-x-px translate-y-px" />
            </button>
          </div>
          <p className="text-[10px] text-[#9CA3AF] text-center mt-3 leading-relaxed">
            AI advice is preliminary. Final design is done by our registered architect team.
          </p>
        </div>
      </div>
    </section>
  );
}

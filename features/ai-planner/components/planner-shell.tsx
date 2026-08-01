"use client";

import { useMutation } from "@tanstack/react-query";
import { Bot, RefreshCw, Send, ArrowRight, ChevronDown, Check, Sparkles, Star, ChevronLeft, Layout, Ruler, Shield } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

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

export function PlannerShell() {
  const [step, setStep] = useState<number>(1);
  const [bhk, setBhk] = useState("3 BHK");
  const [kitchen, setKitchen] = useState("Modular - open");
  const [specials, setSpecials] = useState<string[]>(["Pooja room", "Home office", "Gym"]);
  const [features, setFeatures] = useState<string[]>(["Solar panels", "EV charging"]);
  const [vastu, setVastu] = useState("Yes - full Vastu");
  const [plotSize, setPlotSize] = useState("1800");
  const [budget, setBudget] = useState("8500000");
  const [chatInput, setChatInput] = useState("");
  const [toastText, setToastText] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  // Flash visual "Updating..." overlay state on selection changes:
  const [updatingPreview, setUpdatingPreview] = useState(false);

  const triggerPreviewFlash = () => {
    setUpdatingPreview(true);
    setTimeout(() => setUpdatingPreview(false), 600);
  };

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      sender: "bot",
      text: "Good morning, Ranjan. I'm your GrihaBandhu AI architect. Select your home preferences on the left, and I will generate a custom concept and optimized Vastu-compliant layout for you.",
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
    triggerPreviewFlash();
  };

  const handleSend = () => {
    const text = chatInput.trim();
    if (!text || isThinking) return;
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: "user", text }]);
    setChatInput("");
    chatMutation.mutate(text);
  };

  // Helper custom option pill selector
  const renderSelectionChip = (label: string, isSelected: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      className={cn(
        "px-4 py-2.5 rounded-full text-xs font-semibold hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center gap-1.5 shadow-sm",
        isSelected
          ? "bg-[#2B123C] text-white border border-[#2B123C]"
          : "bg-white text-zinc-550 border border-zinc-200 hover:border-zinc-350"
      )}
    >
      {isSelected && <Check className="size-3.5" />}
      {label}
    </button>
  );

  return (
    <div className="space-y-8 text-left">

      {/* ── 1. HERO SECTION: AI Workspace Header ─────────────────────────── */}
      <div className="pt-2 pb-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#C9A24D] uppercase leading-none block mb-1">
              Architectural Co-Pilot
            </span>
            <h1 className="font-serif font-medium text-[38px] sm:text-[56px] tracking-[-0.03em] leading-[0.95] text-[#0D0B0E]">
              AI Home Planner
            </h1>
            <p className="mt-3 text-[14px] sm:text-[16px] text-zinc-500 font-sans leading-normal">
              Design your dream home with AI. • Personalized layouts • Smart recommendations • Vastu-aware planning
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-[11.5px] text-zinc-400 font-mono">
              <span>Project <strong className="text-[#0D0B0E] font-bold">Villa Ranchi</strong></span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span>Step <strong className="text-[#0D0B0E] font-bold">{step} of 5</strong></span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0 select-none">
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              <span className="size-1.5 bg-[#2B123C] rounded-full animate-pulse" />
              ✨ AI Ready
            </span>
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              95% Accuracy
            </span>
            <span className="px-3.5 py-1.5 bg-white border border-black/[0.04] text-[11px] font-sans font-medium text-zinc-550 rounded-full shadow-sm flex items-center gap-1.5">
              Personalized Design
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. TWO PANEL WORKSPACE LAYOUT ─────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-2">

        {/* LEFT PANEL: Preference Form Questions */}
        <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm flex flex-col justify-between h-[650px] relative select-none">

          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-black/[0.04] pb-4">
              <div>
                <h3 className="font-serif font-medium text-[20px] tracking-[-0.03em] text-[#0D0B0E]">Preferences</h3>
                <p className="text-[10px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">Lifestyle Questionnaire</p>
              </div>

              {/* Progress Tracker bar */}
              <div className="text-right">
                <span className="text-[11px] font-mono font-bold text-zinc-400">Design Progress</span>
                <div className="flex items-center gap-1 mt-1 text-[11px] font-mono text-[#2B123C] font-bold">
                  <span>●</span>
                  <div className="w-16 h-[2px] bg-zinc-200 relative overflow-hidden">
                    <div className="absolute inset-y-0 left-0 bg-[#2B123C] transition-all duration-300" style={{ width: `${step * 20}%` }} />
                  </div>
                  <span>{step * 20}%</span>
                </div>
              </div>
            </div>

            {/* Modular Question Cards */}
            <div className="min-h-[360px] flex flex-col justify-center">

              {step === 1 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Bedrooms</h4>
                  <p className="text-[13px] text-[#6B7280]">Select the target BHK count suitable for your family requirements.</p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {bhkOptions.map((o) => renderSelectionChip(o, bhk === o, () => { setBhk(o); triggerPreviewFlash(); }))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Kitchen Layout</h4>
                  <p className="text-[13px] text-[#6B7280]">Choose kitchen accessibility configurations (open style, traditional partitioned, etc.).</p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {kitchenOptions.map((o) => renderSelectionChip(o, kitchen === o, () => { setKitchen(o); triggerPreviewFlash(); }))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Special Utility Rooms</h4>
                  <p className="text-[13px] text-[#6B7280]">Select custom luxury zones and compliance spaces to add to the blueprints.</p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {specialOptions.map((o) => renderSelectionChip(o, specials.includes(o), () => toggle(o, specials, setSpecials)))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Future-Ready Systems</h4>
                  <p className="text-[13px] text-[#6B7280]">Add eco-friendly green details and automated systems to secure pricing reserves.</p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {featureOptions.map((o) => renderSelectionChip(o, features.includes(o), () => toggle(o, features, setFeatures)))}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4 animate-fadeIn">
                  <h4 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Vastu Compliance &amp; Limits</h4>
                  <p className="text-[13px] text-[#6B7280]">Select regulatory Vastu coverage along with exact structural measurements.</p>

                  <div className="flex flex-wrap gap-2.5">
                    {vastuOptions.map((o) => renderSelectionChip(o, vastu === o, () => { setVastu(o); triggerPreviewFlash(); }))}
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2 text-left">
                    <div>
                      <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-1.5">Plot Size (sqft)</span>
                      <input
                        type="number"
                        value={plotSize}
                        onChange={(e) => { setPlotSize(e.target.value); triggerPreviewFlash(); }}
                        className="h-11 w-full rounded-xl border border-black/[0.06] bg-white px-3.5 text-xs text-[#0D0B0E] outline-none focus:border-[#2B123C] transition-all"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-1.5">Max Budget Limits (INR)</span>
                      <input
                        type="text"
                        value={budget}
                        onChange={(e) => { setBudget(e.target.value); triggerPreviewFlash(); }}
                        className="h-11 w-full rounded-xl border border-black/[0.06] bg-white px-3.5 text-xs text-[#0D0B0E] outline-none focus:border-[#2B123C] transition-all"
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Bottom control row */}
          <div className="border-t border-black/[0.04] pt-4.5 flex justify-between gap-3">
            <div className="flex gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="size-4" /> Previous
                </button>
              )}
              <button
                type="button"
                onClick={() => showToast("Progress saved to draft storage.")}
                className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Save Draft
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (step < 5) {
                    setStep((s) => s + 1);
                  } else {
                    generateMutation.mutate();
                  }
                }}
                className="h-11 px-4.5 rounded-full bg-white border border-black/[0.04] text-[11.5px] font-bold text-zinc-650 hover:bg-zinc-50 transition-all cursor-pointer"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => {
                  if (step < 5) {
                    setStep((s) => s + 1);
                  } else {
                    generateMutation.mutate();
                  }
                }}
                disabled={isThinking}
                className="h-11 px-5 rounded-full bg-[#2B123C] text-white hover:bg-[#1B1023] text-[11.5px] font-bold transition-all flex items-center gap-1 cursor-pointer shadow-sm disabled:opacity-50"
              >
                {step < 5 ? (
                  <>Next Card <ArrowRight className="size-4" /></>
                ) : generateMutation.isPending ? (
                  <><RefreshCw className="size-3.5 animate-spin" /> Compiling...</>
                ) : (
                  "Generate Layout"
                )}
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT PANEL: AI Conversational Architect */}
        <div className="bg-white border border-black/[0.06] rounded-[24px] shadow-sm flex flex-col justify-between h-[650px] overflow-hidden select-none">
          {/* Conversational Header */}
          <div className="flex items-center justify-between border-b border-black/[0.04] px-6 py-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center bg-[#2B123C]/5 text-[#2B123C] rounded-lg">
                <Bot className="size-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#0D0B0E] leading-none">AI Assistant</h3>
                <p className="text-[8px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">Surveillance &amp; Design Agent</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider animate-pulse">
              ● Live Chat
            </span>
          </div>

          {/* ChatGPT Style message list */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

            {/* ChatGPT welcome greeting block */}
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed bg-[#FFFCF6] border border-black/[0.03] text-zinc-650 rounded-bl-sm space-y-3">
                <p className="font-bold text-[#0D0B0E]">👋 Good morning, Ranjan.</p>
                <p>I&apos;ll help design the perfect home. Based on your current options, I&apos;ve noticed you selected:</p>
                <ul className="list-disc list-inside space-y-0.5 font-mono text-[11px] text-zinc-500">
                  <li>{bhk}</li>
                  <li>Home Office</li>
                  <li>Modular Kitchen</li>
                </ul>
                <div className="pt-2 border-t border-black/[0.03] space-y-1 text-[#2B123C] font-bold">
                  <p>✓ Walk-in wardrobe</p>
                  <p>✓ Utility room</p>
                  <p>✓ EV parking</p>
                  <p>✓ Home automation</p>
                </div>
              </div>
            </div>

            {messages.map((m) => (
              <div key={m.id} className={cn("flex", m.sender === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line border",
                    m.sender === "user"
                      ? "bg-[#2B123C] text-white border-[#2B123C] rounded-br-sm shadow-sm"
                      : "bg-[#FFFCF6] border-black/[0.03] text-zinc-650 rounded-bl-sm"
                  )}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="flex justify-start animate-pulse">
                <div className="bg-[#FFFCF6] border border-black/[0.03] text-zinc-400 rounded-2xl rounded-bl-sm px-4 py-3 text-xs inline-flex items-center gap-2">
                  <RefreshCw className="size-3.5 animate-spin text-[#2B123C]" /> AI is thinking...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* ChatGPT Input Bar */}
          <div className="border-t border-black/[0.04] px-6 py-4.5 shrink-0 bg-white">
            <div className="flex items-center gap-2 rounded-full border border-black/[0.04] bg-[#FFFCF6] pl-5 pr-1.5 py-1.5 focus-within:border-[#2B123C] focus-within:bg-white transition-all">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }}
                placeholder="Ask anything – room sizes, Vastu compliance..."
                className="flex-1 min-w-0 bg-transparent text-xs text-[#0D0B0E] outline-none placeholder-zinc-400"
              />
              <button
                onClick={handleSend}
                disabled={isThinking || !chatInput.trim()}
                className="grid size-8 place-items-center rounded-full bg-[#2B123C] hover:bg-[#1B1023] text-white transition-all cursor-pointer shrink-0 disabled:opacity-40"
                type="button"
              >
                <Send className="size-3.5" />
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* ── 3. AI DESIGN PREVIEWS & METRIC STATS ──────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px] pt-4">

        {/* LEFT COLUMN: Blueprint Concept Preview & Recommendations */}
        <div className="space-y-8 text-left select-none">

          {/* Live Preview Card */}
          <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm relative overflow-hidden min-h-[300px]">
            {updatingPreview && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex items-center justify-center z-45 animate-fadeIn">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#2B123C] uppercase tracking-wider">
                  <RefreshCw className="size-4 animate-spin" /> Updating Preview...
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-b border-black/[0.04] pb-4.5 mb-6">
              <div>
                <h3 className="font-serif font-medium text-[20px] tracking-[-0.03em] text-[#0D0B0E]">Generated Floor Plan Preview</h3>
                <p className="text-[10px] text-zinc-450 font-mono tracking-widest uppercase mt-0.5">Concept Blueprints</p>
              </div>
              <span className="px-3 py-1 bg-[#2B123C]/5 text-[#2B123C] border border-[#2B123C]/15 rounded-full text-[9px] font-extrabold uppercase tracking-wider leading-none">
                AI CONCEPT PREVIEW
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-center">
              {/* Concept Details */}
              <div className="space-y-4">
                <span className="text-[10px] font-bold text-[#C9A24D] uppercase tracking-wider block">Target Concept Layout</span>
                <p className="text-xs text-zinc-550 leading-relaxed font-sans">
                  Optimized <strong className="text-[#0D0B0E]">{bhk} structure</strong> layout tailored for your <strong className="text-[#0D0B0E]">{plotSize} sqft plot size</strong>. Highlights include a luxury modular kitchen, integrated study rooms, solar-ready energy systems, and an open layout centered around custom courtyards.
                </p>
                <div className="flex gap-3 text-[11px] font-mono font-bold pt-2">
                  <span className="text-[#2B123C] border border-[#2B123C]/15 bg-[#2B123C]/5 px-2 py-1 rounded">Vastu compliant</span>
                  <span className="text-[#0D0B0E] border border-black/[0.05] bg-zinc-50 px-2 py-1 rounded">Solar ready</span>
                </div>
              </div>

              {/* Layout Visual blueprint rendering mock */}
              <div className="aspect-video relative overflow-hidden rounded-2xl border border-black/[0.04] bg-[#FFFCF6]">
                <img
                  src="/images/luxury_villa_landscape.webp"
                  alt="AI concept layout"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/5" />
                <span className="absolute bottom-2 left-2 text-[8.5px] font-bold text-white bg-black/55 backdrop-blur-sm px-2 py-0.5 rounded uppercase leading-none">
                  Concept Rendering
                </span>
              </div>
            </div>
          </div>

          {/* AI Recommendation Cards */}
          <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-black/[0.04] pb-4 mb-2">
              <span className="grid size-8 place-items-center bg-[#C9A24D]/10 text-[#C9A24D] rounded-lg">
                <Sparkles className="size-4.5" />
              </span>
              <div>
                <h3 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Recommended Layout Suggestions</h3>
                <p className="text-[10px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">AI Insights Highlights</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { title: "Ground Floor Master Suite", desc: `Because you selected ${bhk} layout and Home office workspace, a secluded rear-facing suite maintains focus.`, rating: 5 },
                { title: "Integrated Terrace Garden", desc: `Leveraging your green solar-ready specifications, a custom rooftop setup saves up to 14% AC load.`, rating: 5 }
              ].map((rec, idx) => (
                <div key={idx} className="border border-black/[0.03] bg-[#FFFCF6] rounded-[18px] p-5 flex flex-col justify-between text-left hover:-translate-y-0.5 transition-all duration-200">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <h4 className="font-serif font-medium text-[14px] text-[#0D0B0E] tracking-tight">{rec.title}</h4>
                      <div className="flex gap-0.5">
                        {Array.from({ length: rec.rating }).map((_, i) => (
                          <Star key={i} className="size-2 text-[#C9A24D] fill-[#C9A24D]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-[12px] text-zinc-550 leading-relaxed font-sans">{rec.desc}</p>
                  </div>
                  <button onClick={() => { triggerPreviewFlash(); showToast(`Applying ${rec.title} suggestion...`); }} className="text-[11px] font-bold text-[#2B123C] hover:underline flex items-center gap-1 mt-4 cursor-pointer">
                    View Preview →
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Smart Insights Metrics */}
        <div className="bg-white border border-black/[0.06] rounded-[24px] p-7 shadow-sm space-y-4 self-start lg:sticky lg:top-4 select-none text-left">

          <div className="border-b border-black/[0.04] pb-4 mb-2 flex items-center gap-2">
            <span className="grid size-8 place-items-center bg-[#2B123C]/5 text-[#2B123C] rounded-lg">
              <Layout className="size-4.5" />
            </span>
            <div>
              <h3 className="font-serif font-medium text-[18px] tracking-[-0.02em] text-[#0D0B0E]">Smart Insights</h3>
              <p className="text-[10px] text-zinc-400 font-mono tracking-widest uppercase mt-0.5">Layout Telemetry</p>
            </div>
          </div>

          <div className="space-y-3.5 pt-2">
            {[
              { label: "Estimated Budget", val: "₹82L", desc: "Based on options & plot", color: "#2B123C" },
              { label: "Build Time", val: "13 Months", desc: "Standard schedule target", color: "#0D0B0E" },
              { label: "Natural Lighting", val: "Excellent", desc: "AI shadows angle projection", color: "#2B123C" },
              { label: "Energy Efficiency", val: "92%", desc: "Solar & insulation ready", color: "#2B123C" },
              { label: "Vastu Score", val: "95%", desc: "Entrance & kitchen compliance", color: "#C9A24D" }
            ].map((insight) => (
              <div key={insight.label} className="border-b border-black/[0.03] last:border-b-0 pb-3 last:pb-0 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-sans font-medium uppercase tracking-[0.08em] text-[#8B8B8B] block leading-none">{insight.label}</span>
                  <span className="text-[11.5px] text-zinc-400 mt-1 block truncate leading-none">{insight.desc}</span>
                </div>
                <strong className={cn("text-[20px] font-mono font-semibold tracking-tight", insight.label === "Vastu Score" ? "text-[#C9A24D]" : "text-[#0D0B0E]")}>
                  {insight.val}
                </strong>
              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
}

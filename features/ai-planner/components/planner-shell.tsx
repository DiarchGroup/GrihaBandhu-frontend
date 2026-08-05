"use client";

import { useMutation } from "@tanstack/react-query";
import { 
  Bot, RefreshCw, Send, ArrowRight, Check, Sparkles, Star, ChevronLeft, 
  Layout, Ruler, Shield, Zap, Home, Grid, Trees, Box, Image as ImageIcon, 
  Mic, Paperclip, ChevronRight, BarChart3, Settings2, Download, Eye, Maximize2 
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// --- TYPES ---
type Message = {
  id: string;
  sender: "user" | "bot";
  text: string;
  isStreaming?: boolean;
  type?: "text" | "blueprint" | "budget" | "inspiration";
};

type Step = "lifestyle" | "rooms" | "interior" | "outdoor" | "review";

// --- MOCK API ---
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

// --- OPTIONS ---
const lifestyleOptions = [
  { id: "villa", title: "Luxury Villa", desc: "Spacious independent living", icon: Home },
  { id: "duplex", title: "Modern Duplex", desc: "Multi-level contemporary", icon: Grid },
  { id: "courtyard", title: "Courtyard Home", desc: "Nature-integrated design", icon: Trees },
  { id: "minimal", title: "Minimalist", desc: "Clean lines & open spaces", icon: Box },
];

const roomsOptions = [
  { id: "2bhk", title: "2 BHK", desc: "Efficient & Cozy", icon: Layout },
  { id: "3bhk", title: "3 BHK", desc: "Perfect for families", icon: Layout },
  { id: "4bhk", title: "4 BHK", desc: "Spacious living", icon: Layout },
  { id: "5bhk", title: "5+ BHK", desc: "Ultra Luxury", icon: Layout },
];

// --- MAIN COMPONENT ---
export function PlannerShell() {
  const [activeStep, setActiveStep] = useState<Step>("lifestyle");
  const [selectedLifestyle, setSelectedLifestyle] = useState("villa");
  const [selectedRooms, setSelectedRooms] = useState("3bhk");
  
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      sender: "bot",
      text: "Welcome to GrihaBandhu Studio. I'm your personal AI Architect. To begin designing your 10+ crore luxury residence, select your primary lifestyle concept, or just tell me what you're dreaming of.",
    },
  ]);
  
  const [isGenerated, setIsGenerated] = useState(false);
  const [viewMode, setViewMode] = useState<"2d" | "3d" | "walkthrough">("2d");

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle Chat Submit
  const handleSend = () => {
    const text = chatInput.trim();
    if (!text) return;
    
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: "user", text }]);
    setChatInput("");
    
    // Simulate AI thinking and rich response
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: "I've analyzed your requirements. Generating a high-fidelity architectural blueprint optimizing for natural light and Vastu compliance...",
          isStreaming: false,
        }
      ]);
      
      setTimeout(() => {
        setIsGenerated(true);
      }, 1500);
      
    }, 800);
  };

  return (
    <div className="flex flex-col h-full bg-[#FCFAF6] font-sans overflow-hidden rounded-[32px]">
      
      {/* --- CSS Animations & Overrides --- */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(43, 10, 69, 0); }
          50% { box-shadow: 0 0 20px 2px rgba(43, 10, 69, 0.2); }
        }
        @keyframes typing {
          0% { opacity: 0.3; transform: translateY(2px); }
          50% { opacity: 1; transform: translateY(-2px); }
          100% { opacity: 0.3; transform: translateY(2px); }
        }
        .ai-glass {
          background: rgba(255,255,255,0.7);
          backdrop-filter: blur(40px) saturate(180%);
          border: 1px solid rgba(255,255,255,0.4);
        }
        .ai-card {
          transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ai-card:hover {
          transform: translateY(-4px) scale(1.01);
          box-shadow: 0 20px 40px -10px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04);
        }
      `}} />

      {/* --- TOP NAVIGATION BAR --- */}
      <div className="h-20 shrink-0 border-b border-[#ECE6DD] bg-white/50 backdrop-blur-xl flex items-center justify-between px-8 z-40">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="font-serif text-[22px] text-[#111827] leading-none tracking-tight">AI Studio</h1>
            <p className="text-[12px] font-medium text-[#6B7280] mt-1 uppercase tracking-widest">Project <span className="text-[#D4A34A]">Villa Patna Phase 1</span></p>
          </div>
        </div>

        {/* Step Journey */}
        <div className="hidden md:flex items-center gap-2">
          <StepPill active={activeStep === "lifestyle"} label="Lifestyle" onClick={() => setActiveStep("lifestyle")} />
          <div className="w-6 h-px bg-zinc-200" />
          <StepPill active={activeStep === "rooms"} label="Rooms" onClick={() => setActiveStep("rooms")} />
          <div className="w-6 h-px bg-zinc-200" />
          <StepPill active={activeStep === "interior"} label="Interior" onClick={() => setActiveStep("interior")} />
          <div className="w-6 h-px bg-zinc-200" />
          <StepPill active={activeStep === "outdoor"} label="Outdoor" onClick={() => setActiveStep("outdoor")} />
          <div className="w-6 h-px bg-zinc-200" />
          <StepPill active={activeStep === "review"} label="Review" onClick={() => setActiveStep("review")} />
        </div>

        <div className="flex items-center gap-3">
          <button className="h-10 px-4 rounded-full border border-[#ECE6DD] bg-white text-xs font-medium tracking-wide text-[#111827] hover:bg-zinc-50 transition-colors shadow-sm flex items-center gap-2">
            <Download className="size-4" /> Export
          </button>
          <button 
            onClick={() => setIsGenerated(true)}
            className="h-10 px-5 rounded-full bg-[#111827] text-white text-xs font-medium tracking-wide hover:bg-black transition-colors shadow-[0_4px_15px_rgba(0,0,0,0.15)] flex items-center gap-2">
            <Sparkles className="size-4 text-[#D4A34A]" /> Generate
          </button>
        </div>
      </div>

      {/* --- MAIN WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT PANEL: AI Chat Assistant */}
        <div className="w-[420px] shrink-0 border-r border-[#ECE6DD] bg-white/40 backdrop-blur-md flex flex-col relative z-30">
          
          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 pb-32 scrollbar-none">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex gap-4 max-w-[90%]", msg.sender === "user" ? "ml-auto flex-row-reverse" : "")}>
                
                {msg.sender === "bot" && (
                  <div className="size-8 shrink-0 rounded-full bg-[#2B0A45] flex items-center justify-center shadow-md">
                    <Sparkles className="size-4 text-white" />
                  </div>
                )}

                <div className={cn(
                  "p-4 rounded-[20px] text-[14px] leading-relaxed shadow-sm ai-card",
                  msg.sender === "user" 
                    ? "bg-[#111827] text-white rounded-tr-none" 
                    : "bg-white border border-[#ECE6DD] text-[#374151] rounded-tl-none"
                )}>
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Floating AI Command Bar */}
          <div className="absolute bottom-6 left-6 right-6">
            <div className="ai-glass p-1.5 rounded-[24px] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.1)] flex items-center gap-2 group focus-within:ring-2 focus-within:ring-[#2B0A45]/20 transition-all">
              <button className="size-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-600 hover:bg-black/5 transition-colors shrink-0">
                <Paperclip className="size-5" />
              </button>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask anything or generate ideas..."
                className="flex-1 bg-transparent border-none focus:outline-none text-[15px] font-medium text-[#111827] placeholder:text-zinc-400 px-2"
              />
              <button className="size-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-600 hover:bg-black/5 transition-colors shrink-0">
                <Mic className="size-5" />
              </button>
              <button 
                onClick={handleSend}
                className={cn(
                  "size-10 rounded-full flex items-center justify-center transition-all duration-300 shrink-0 shadow-sm",
                  chatInput.trim() ? "bg-[#2B0A45] text-white hover:scale-105" : "bg-zinc-100 text-zinc-400"
                )}>
                <ArrowRight className="size-5" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Dynamic Canvas */}
        <div className="flex-1 relative overflow-y-auto bg-[#F8F9FA] p-8">
          
          {!isGenerated ? (
            /* --- STATE 1: Preferences / Selection --- */
            <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
              
              {/* Floating KPIs Dashboard */}
              <div className="grid grid-cols-4 gap-3">
                <KPICard icon={<Shield className="text-[#2B0A45]" />} label="Vastu Compliance" value="--" trend="--" />
                <KPICard icon={<Zap className="text-[#2B0A45]" />} label="Energy Score" value="--" trend="--" />
                <KPICard icon={<BarChart3 className="text-[#D4A34A]" />} label="Budget Prediction" value="--" trend="--" />
                <KPICard icon={<Layout className="text-[#2B0A45]" />} label="Layout Score" value="--/10" trend="--" />
              </div>

              <div>
                <h2 className="font-serif text-[26px] text-[#111827] mb-1">Select your architectural concept</h2>
                <p className="text-[14px] text-zinc-500 mb-4">Choose a base lifestyle layout to anchor the AI generations.</p>
                
                <div className="grid grid-cols-2 gap-3">
                  {lifestyleOptions.map((opt) => (
                    <SelectionCard 
                      key={opt.id}
                      icon={opt.icon}
                      title={opt.title}
                      desc={opt.desc}
                      selected={selectedLifestyle === opt.id}
                      onClick={() => setSelectedLifestyle(opt.id)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-serif text-[26px] text-[#111827] mb-2">Spatial Requirements</h2>
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {roomsOptions.map((opt) => (
                    <SelectionCard 
                      key={opt.id}
                      icon={opt.icon}
                      title={opt.title}
                      desc={opt.desc}
                      selected={selectedRooms === opt.id}
                      onClick={() => setSelectedRooms(opt.id)}
                      small
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* --- STATE 2: Blueprint Generated Workspace --- */
            <div className="h-full flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-700">
              
              {/* Canvas Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-serif text-[28px] text-[#111827]">Luxury Villa Concept A</h2>
                  <p className="text-[14px] text-zinc-500 font-medium">Optimized for natural cross-ventilation and 98% Vastu.</p>
                </div>

                <div className="ai-glass rounded-full p-1 flex items-center gap-1 shadow-sm">
                  <ViewToggle active={viewMode === "2d"} label="2D Blueprint" onClick={() => setViewMode("2d")} />
                  <ViewToggle active={viewMode === "3d"} label="3D Render" onClick={() => setViewMode("3d")} />
                  <ViewToggle active={viewMode === "walkthrough"} label="Walkthrough" onClick={() => setViewMode("walkthrough")} />
                </div>
              </div>

              <div className="flex-1 flex gap-6 min-h-[600px]">
                
                {/* Main Render Area */}
                <div className="flex-1 bg-white rounded-[32px] border border-[#ECE6DD] shadow-[0_20px_50px_rgba(0,0,0,0.04)] relative overflow-hidden group">
                  
                  {/* Mock Blueprint/Render Image */}
                  <img 
                    src={viewMode === "3d" ? "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2075&auto=format&fit=crop" : "https://images.unsplash.com/photo-1600607688066-890987f18a86?q=80&w=2070&auto=format&fit=crop"} 
                    alt="Render" 
                    className={cn(
                      "w-full h-full object-cover transition-all duration-1000",
                      viewMode === "2d" ? "grayscale opacity-80" : "grayscale-0 opacity-100"
                    )}
                  />
                  
                  {/* Glass Controls Overlay */}
                  <div className="absolute top-6 right-6 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="size-10 rounded-full ai-glass flex items-center justify-center hover:scale-110 transition-transform shadow-md text-zinc-700"><Maximize2 className="size-4" /></button>
                    <button className="size-10 rounded-full ai-glass flex items-center justify-center hover:scale-110 transition-transform shadow-md text-zinc-700"><Settings2 className="size-4" /></button>
                  </div>

                  {/* Vastu Grid Overlay Simulation */}
                  {viewMode === "2d" && (
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20 pointer-events-none mix-blend-overlay" />
                  )}
                </div>

                {/* Right Sidebar Insights */}
                <div className="w-[320px] space-y-4 shrink-0">
                  <div className="bg-white rounded-[24px] p-5 border border-[#ECE6DD] shadow-sm ai-card">
                    <h3 className="text-[13px] font-bold uppercase tracking-widest text-zinc-400 mb-4">AI Cost Simulator</h3>
                    <div className="text-[32px] font-serif text-[#111827] leading-none mb-1">₹8.45 Cr</div>
                    <p className="text-[13px] text-[#2B0A45] font-semibold mb-5">15% under budget</p>
                    
                    <div className="space-y-3">
                      <CostRow label="Structure" value="₹3.2 Cr" percent={40} />
                      <CostRow label="Interiors" value="₹2.8 Cr" percent={35} />
                      <CostRow label="MEP" value="₹1.5 Cr" percent={15} />
                    </div>
                  </div>

                  <div className="bg-white rounded-[24px] p-5 border border-[#ECE6DD] shadow-sm ai-card">
                    <h3 className="text-[13px] font-bold uppercase tracking-widest text-zinc-400 mb-4">Sustainability</h3>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="size-14 rounded-full border-4 border-[#2B0A45] flex items-center justify-center">
                        <span className="text-[16px] font-bold text-[#2B0A45]">92</span>
                      </div>
                      <div>
                        <p className="text-[14px] font-bold text-[#111827]">LEED Gold Spec</p>
                        <p className="text-[12px] text-zinc-500">Exceptional rating</p>
                      </div>
                    </div>
                    <button className="w-full py-2.5 rounded-[12px] bg-zinc-50 text-[13px] font-semibold text-[#111827] hover:bg-zinc-100 transition-colors">
                      View full report
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

// --- SUB-COMPONENTS ---

function StepPill({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 tracking-wide select-none",
        active ? "bg-[#613689] text-white shadow-inner border border-white/25" : "text-zinc-500 hover:text-zinc-700 hover:bg-black/5"
      )}
    >
      {label}
    </button>
  );
}

function KPICard({ icon, label, value, trend }: { icon: any, label: string, value: string, trend: string }) {
  return (
    <div className="bg-white rounded-[16px] p-3 border border-[#ECE6DD] shadow-sm ai-card flex items-center gap-3">
      <div className="size-8 rounded-full bg-zinc-50 flex items-center justify-center shrink-0">
        {React.cloneElement(icon, { className: cn(icon.props.className, "size-4") })}
      </div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-0.5">{label}</p>
        <div className="flex items-baseline gap-1.5">
          <p className="text-[18px] font-serif font-medium text-[#111827]">{value}</p>
          <span className="text-[11px] font-bold text-[#2B0A45]">{trend}</span>
        </div>
      </div>
    </div>
  )
}

function SelectionCard({ icon: Icon, title, desc, selected, onClick, small }: { icon: any, title: string, desc: string, selected: boolean, onClick: () => void, small?: boolean }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "relative bg-white rounded-[20px] border cursor-pointer ai-card overflow-hidden transition-all duration-400 group",
        small ? "p-3" : "p-4",
        selected 
          ? "border-[#2B0A45] shadow-[0_10px_30px_rgba(43,10,69,0.15)] ring-1 ring-[#2B0A45]" 
          : "border-[#ECE6DD] shadow-sm hover:border-zinc-300"
      )}
    >
      {/* Selected Background Glow */}
      {selected && <div className="absolute inset-0 bg-gradient-to-br from-[#2B0A45]/5 to-transparent pointer-events-none" />}
      
      <div className="relative z-10 flex items-start gap-3">
        <div className={cn(
          "shrink-0 rounded-[12px] flex items-center justify-center transition-colors",
          small ? "size-8" : "size-10",
          selected ? "bg-[#2B0A45] text-[#D4A34A] shadow-md" : "bg-zinc-50 text-zinc-400 group-hover:bg-zinc-100 group-hover:text-zinc-700"
        )}>
          <Icon className={small ? "size-4" : "size-5"} />
        </div>
        <div>
          <h3 className={cn("font-bold text-[#111827] mb-0.5 transition-colors", small ? "text-[14px]" : "text-[16px]", selected && "text-[#2B0A45]")}>{title}</h3>
          <p className="text-[12px] text-zinc-500 font-medium leading-snug">{desc}</p>
        </div>
      </div>
    </div>
  )
}

function ViewToggle({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-4 py-1.5 rounded-full text-[12px] font-bold transition-all duration-300",
        active ? "bg-white text-[#111827] shadow-sm scale-105" : "text-zinc-500 hover:text-zinc-800"
      )}
    >
      {label}
    </button>
  );
}

function CostRow({ label, value, percent }: { label: string, value: string, percent: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[12px] font-bold mb-1.5">
        <span className="text-zinc-500">{label}</span>
        <span className="text-[#111827]">{value}</span>
      </div>
      <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#2B0A45] to-[#4C1D95] rounded-full" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

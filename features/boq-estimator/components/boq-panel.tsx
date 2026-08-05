"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check, Plus, Minus, MoreVertical, Boxes, Grid3x3, Droplets, Zap, PaintRoller,
  Package, ShieldCheck, Sparkles, AlertTriangle, FileDown, Search, Activity,
  Leaf, ArrowUpRight, ArrowDownRight, Factory, Cpu, TrendingUp, Filter, MessageSquare, Landmark
} from "lucide-react";
import { cn } from "@/lib/utils";

type BoqLine = {
  id: string;
  label: string;
  category: string;
  quantity: number;
  unitRate: number;
  unit: string;
  total: number;
};

type BoqResponse = {
  lines: BoqLine[];
  totals: { subtotal: number; gst: number; grandTotal: number; gstRate: number };
};

// --- MOCK API ---
async function fetchBoq(): Promise<BoqResponse> {
  const response = await fetch("/api/boq");
  if (!response.ok) throw new Error("Unable to load BOQ");
  return response.json();
}

async function patchBoq(input: { id: string; quantity: number }): Promise<BoqResponse> {
  const response = await fetch("/api/boq", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Unable to update BOQ quantity");
  return response.json();
}

const tabs = ["All", "Structure", "Flooring", "Electrical", "Plumbing", "Finishes", "MEP"] as const;

function classify(line: BoqLine): { tab: string; icon: typeof Boxes } {
  const id = line.id.toLowerCase();
  const cat = line.category.toLowerCase();
  if (id.includes("tile") || cat.includes("floor")) return { tab: "Flooring", icon: Grid3x3 };
  if (id.includes("pipe") || id.includes("plumb") || cat.includes("plumb") || cat.includes("sanitary")) return { tab: "Plumbing", icon: Droplets };
  if (id.includes("wire") || id.includes("elect") || cat.includes("elect")) return { tab: "Electrical", icon: Zap };
  if (id.includes("paint") || id.includes("finish") || cat.includes("finish")) return { tab: "Finishes", icon: PaintRoller };
  if (id.includes("cement") || id.includes("steel") || id.includes("sand") || id.includes("block") || id.includes("brick") || id.includes("aggregate") || cat.includes("civil") || cat.includes("structural"))
    return { tab: "Structure", icon: Boxes };
  return { tab: "MEP", icon: Package };
}

export function BoqPanel() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["boq"], queryFn: fetchBoq });

  const [activeTab, setActiveTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const updateQuantity = useMutation({
    mutationFn: patchBoq,
    onSuccess: (nextBoq) => queryClient.setQueryData(["boq"], nextBoq),
  });

  const lines = data?.lines ?? [];

  // Derived Totals
  const civilSubtotal = useMemo(
    () => data?.totals.subtotal ?? lines.reduce((sum, l) => sum + l.quantity * l.unitRate, 0),
    [data?.totals.subtotal, lines]
  );
  
  const gst = useMemo(() => data?.totals.gst ?? civilSubtotal * 0.18, [civilSubtotal, data?.totals.gst]);
  const logistics = Math.round(civilSubtotal * 0.04);
  const labor = Math.round(civilSubtotal * 0.12);
  const contingency = Math.round(civilSubtotal * 0.03);
  const grandTotal = Math.round(civilSubtotal + gst + logistics + labor + contingency);
  
  const budget = 5500000;
  const savings = Math.max(0, budget - grandTotal);
  const budgetHealth = grandTotal <= budget ? "Healthy" : "Over Budget";

  const updateStep = (line: BoqLine, inc: boolean) => {
    const step = line.unit === "kg" ? 100 : line.unit === "bag" ? 10 : 25;
    const newQty = inc ? line.quantity + step : Math.max(0, line.quantity - step);
    updateQuantity.mutate({ id: line.id, quantity: newQty });
  };

  const visibleLines = useMemo(() => {
    const matched = activeTab === "All" ? lines : lines.filter((l) => classify(l).tab === activeTab);
    if (!searchQuery.trim()) return matched;
    return matched.filter((l) => l.label.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [lines, activeTab, searchQuery]);

  const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  const shortInr = (n: number) => `₹${(n / 100000).toFixed(2)}L`;

  return (
    <div className="font-sans text-[#0D0B0E] -m-8 bg-[#FAFAFA] min-h-[90vh] pb-32">
      
      {/* --- CSS Overrides --- */}
      <style dangerouslySetInnerHTML={{ __html: `
        .glass-card {
          background: rgba(255,255,255,0.7);
          backdrop-filter: blur(24px) saturate(180%);
          border: 1px solid rgba(255,255,255,0.8);
          box-shadow: 0 4px 24px -8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,1);
        }
        .apple-shadow {
          box-shadow: 0 20px 40px -10px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04);
        }
        .interactive-card {
          transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .interactive-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 30px 60px -15px rgba(0,0,0,0.1), 0 2px 5px rgba(0,0,0,0.05);
        }
        .pulse-dot {
          animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}} />

      {/* ── 1. EXECUTIVE DASHBOARD HERO ───────────────────────────────────── */}
      <div className="bg-white/60 backdrop-blur-3xl border-b border-black/[0.04] px-8 pt-10 pb-10 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 max-w-[1600px] mx-auto">
          
          {/* Left: Project Identity */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[11px] font-semibold text-purple-600 bg-purple-50 px-2 py-1 rounded-md flex items-center gap-1.5 border border-purple-100">
                <span className="size-1.5 bg-purple-500 rounded-full pulse-dot" /> AI Optimizing Live
              </span>
            </div>
            
            <h1 className="font-serif text-[42px] tracking-[-0.03em] leading-none text-[#111827] mb-3">
              Villa Patna Phase 1
            </h1>
            
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] font-medium text-zinc-500">
              <span>ID: <strong className="text-[#111827]">GRB-2026-0412</strong></span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span>Phase: <strong className="text-[#111827]">Procurement</strong></span>
              <span className="size-1 bg-zinc-300 rounded-full" />
              <span className="flex items-center gap-1"><Sparkles className="size-3 text-[#7C3AED]" /> Last synced 2m ago</span>
            </div>
          </div>

          {/* Right: Floating KPIs Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
            <HeroKPI label="Estimated Cost" value={shortInr(grandTotal)} icon={<Landmark className="text-[#D4A34A]" />} trend={`-${(savings/(grandTotal+savings+0.0001)*100).toFixed(1)}% AI Savings`} />
            <HeroKPI label="Budget Health" value={budgetHealth} icon={<Activity className={budgetHealth === "Healthy" ? "text-purple-500" : "text-yellow-600"} />} trend={`₹${(savings/100000).toFixed(1)}L Buffer`} />
            <HeroKPI label="Supplier Trust" value="94/100" icon={<ShieldCheck className="text-purple-500" />} trend="Highly Reliable" />
            <HeroKPI label="Carbon Score" value="A+" icon={<Leaf className="text-purple-600" />} trend="LEED Ready" />
          </div>

        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-8 py-8 flex flex-col lg:flex-row gap-8 items-start">
        
        {/* ── 2. MAIN WORKSPACE (LEFT) ────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-6">
          
          {/* Command Bar (Search & Filters) */}
          <div className="glass-card rounded-[24px] p-2 flex items-center gap-2 mb-2 z-30">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4.5 text-zinc-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask AI to find materials, suppliers, or insights..." 
                className="w-full bg-transparent border-none pl-11 pr-4 py-3 text-[14px] font-medium placeholder:text-zinc-400 focus:outline-none"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 bg-zinc-100 rounded-md text-[10px] font-bold text-zinc-500 tracking-widest border border-zinc-200">
                ⌘K
              </div>
            </div>
            <div className="w-px h-8 bg-zinc-200 mx-2" />
            <button className="h-10 px-4 rounded-xl flex items-center gap-2 text-[13px] font-bold text-zinc-600 hover:bg-zinc-100 transition-colors">
              <Filter className="size-4" /> Filters
            </button>
            <button className="h-10 px-4 rounded-xl flex items-center gap-2 text-[13px] font-bold text-zinc-600 hover:bg-zinc-100 transition-colors">
              <FileDown className="size-4" /> Export
            </button>
          </div>

          {/* Segmented Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-5 py-2.5 rounded-full text-[14px] font-bold whitespace-nowrap transition-all duration-300",
                  activeTab === tab 
                    ? "bg-[#111827] text-white shadow-md scale-105" 
                    : "bg-white text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 border border-black/[0.04]"
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Intelligent Procurement Cards */}
          <div className="space-y-4">
            {visibleLines.map((line) => {
              const { icon: Icon } = classify(line);
              
              return (
                <div key={line.id} className="bg-white rounded-[24px] p-5 border border-black/[0.04] interactive-card group relative">
                  <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                    
                    {/* Visual & Identity */}
                    <div className="flex items-center gap-4 flex-1">
                      <div className="size-16 rounded-[16px] bg-zinc-50 border border-black/[0.04] flex items-center justify-center shrink-0 group-hover:bg-[#2B0A45]/5 transition-colors">
                        <Icon className="size-7 text-zinc-400 group-hover:text-[#2B0A45] transition-colors" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[16px] text-[#111827] mb-1 truncate">{line.label}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">
                          <span className="text-zinc-500">{line.category}</span>
                          <span className="size-1 bg-zinc-300 rounded-full" />
                          <span className="flex items-center gap-1 text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded-md">
                            <Check className="size-3" /> UltraTech Verified
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* AI Insights & Pricing */}
                    <div className="flex items-center justify-between sm:justify-end gap-8 flex-1 sm:flex-none">
                      
                      {/* Price & Volatility */}
                      <div className="text-right">
                        <p className="text-[14px] font-bold text-[#111827]">₹{line.unitRate}<span className="text-[11px] font-normal text-zinc-400">/{line.unit}</span></p>
                        <p className="text-[11px] text-purple-500 font-semibold flex items-center justify-end gap-0.5 mt-0.5">
                          <TrendingUp className="size-3" /> Below market
                        </p>
                      </div>

                      {/* Quantity Stepper */}
                      <div className="bg-[#F8F9FA] rounded-full p-1.5 flex items-center border border-black/[0.04] shadow-sm">
                        <button 
                          onClick={() => updateStep(line, false)}
                          className="size-8 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-all text-zinc-600 hover:text-[#111827]"
                        >
                          <Minus className="size-4" />
                        </button>
                        <div className="w-16 text-center font-mono font-bold text-[15px] text-[#111827] select-none">
                          {line.quantity}
                        </div>
                        <button 
                          onClick={() => updateStep(line, true)}
                          className="size-8 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-all text-zinc-600 hover:text-[#111827]"
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>

                      {/* Total Cost */}
                      <div className="text-right w-28">
                        <p className="text-[11px] font-bold tracking-widest uppercase text-zinc-400 mb-1">Line Total</p>
                        <p className="font-mono font-bold text-[18px] text-[#2B0A45] tracking-tight">{inr(line.quantity * line.unitRate)}</p>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}
            
            {visibleLines.length === 0 && (
              <div className="h-64 flex flex-col items-center justify-center bg-white rounded-[24px] border border-dashed border-zinc-300">
                <Search className="size-8 text-zinc-300 mb-3" />
                <p className="text-[15px] font-bold text-zinc-500">No materials found.</p>
                <p className="text-[13px] text-zinc-400">Ask the AI Copilot to suggest alternatives.</p>
              </div>
            )}
          </div>
        </div>

        {/* ── 3. EXECUTIVE FINANCIAL SIDEBAR (RIGHT) ──────────────────────── */}
        <div className="w-full lg:w-[400px] shrink-0 space-y-6 sticky top-[130px]">
          
          {/* Main Financial Breakdown Card */}
          <div className="bg-[#111827] rounded-[32px] p-7 text-white apple-shadow relative overflow-hidden">
            {/* Ambient background glow */}
            <div className="absolute -top-20 -right-20 size-64 bg-[#7C3AED] rounded-full blur-[80px] opacity-20 pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 size-64 bg-[#D4A34A] rounded-full blur-[80px] opacity-10 pointer-events-none" />
            
            <div className="relative z-10">
              <h2 className="text-[12px] font-bold tracking-widest uppercase text-zinc-400 mb-4 flex items-center gap-2">
                <Cpu className="size-4 text-[#D4A34A]" /> AI Cost Projection
              </h2>
              
              <div className="mb-8">
                <p className="text-[42px] font-serif font-medium leading-none tracking-tight mb-2">
                  {inr(grandTotal)}
                </p>
                <div className="flex items-center justify-between mb-8">
                  <span className="bg-purple-500/20 text-purple-400 px-2 py-1 rounded-md flex items-center gap-1">
                    <ArrowDownRight className="size-3" /> ₹{(savings/100000).toFixed(1)}L Savings
                  </span>
                  <span className="text-zinc-400">vs Standard BOQ</span>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <BreakdownRow label="Base Materials" value={inr(civilSubtotal)} />
                <BreakdownRow label="GST Projection (18%)" value={inr(gst)} />
                <BreakdownRow label="Transport & Logistics" value={inr(logistics)} />
                <BreakdownRow label="Labor Forecast" value={inr(labor)} />
                <BreakdownRow label="Contingency Buffer" value={inr(contingency)} />
              </div>

              {/* Progress Bar Chart */}
              <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-bold text-zinc-400 uppercase tracking-widest">
                  <span>Budget Utilized</span>
                  <span>{((grandTotal / budget) * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className={cn("h-full rounded-full transition-all duration-1000", grandTotal > budget ? "bg-[#D4A34A]" : "bg-gradient-to-r from-[#D4A34A] to-[#FCD34D]")} 
                    style={{ width: `${Math.min((grandTotal/budget)*100, 100)}%` }} 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ChatGPT Style Insights Cards */}
          <div className="space-y-4">
            <h3 className="text-[14px] font-bold text-[#111827] px-2 flex items-center gap-2">
              <Sparkles className="size-4 text-[#7C3AED]" /> Procurement Intelligence
            </h3>
            
            <InsightCard 
              type="savings"
              title="Bulk Discount Available"
              desc="Group purchasing TMT Steel with Project Horizon unlocks tier-2 pricing."
              impact="-₹1.2L"
            />
            
            <InsightCard 
              type="warning"
              title="Cement Price Forecast"
              desc="Market indices predict a 4% increase in cement prices by next quarter. Consider locking POs now."
              impact="Action Required"
            />
            
            <InsightCard 
              type="eco"
              title="Carbon Neutral Alternative"
              desc="Switching to Fly Ash Bricks reduces carbon footprint by 14% and saves cost."
              impact="-₹45K"
            />
          </div>
        </div>

      </div>

      {/* ── 4. STICKY AI COPILOT ─────────────────────────────────────────── */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <div className="bg-[#111827] rounded-full p-2 pr-6 shadow-[0_20px_50px_rgba(0,0,0,0.2)] border border-white/10 flex items-center gap-3 interactive-card group cursor-pointer">
          <div className="size-10 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#D4A34A] flex items-center justify-center shadow-inner">
            <Sparkles className="size-5 text-white animate-pulse" />
          </div>
          <div>
            <p className="text-[13px] font-bold text-white">Ask AI Copilot</p>
            <p className="text-[11px] text-zinc-400 font-medium">"Find cheaper alternatives for tiles"</p>
          </div>
        </div>
      </div>

    </div>
  );
}

// --- SUB COMPONENTS ---

function HeroKPI({ label, value, icon, trend }: { label: string, value: string, icon: any, trend: string }) {
  return (
    <div className="glass-card rounded-[24px] p-5 flex flex-col interactive-card">
      <div className="flex items-center justify-between mb-3">
        <div className="size-10 rounded-full bg-white shadow-sm flex items-center justify-center">
          {icon}
        </div>
      </div>
      <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 mb-1">{label}</p>
      <p className="text-[24px] font-serif font-medium text-[#111827] leading-none mb-2">{value}</p>
      <p className="text-[11px] font-bold text-zinc-500">{trend}</p>
    </div>
  )
}

function BreakdownRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex items-center justify-between text-[13px]">
      <span className="text-zinc-400 font-medium">{label}</span>
      <span className="text-white font-mono font-bold tracking-tight">{value}</span>
    </div>
  )
}

function InsightCard({ title, desc, impact, type }: { title: string, desc: string, impact: string, type: "savings"|"warning"|"eco" }) {
  return (
    <div className="bg-white rounded-[20px] p-5 border border-black/[0.04] shadow-sm interactive-card cursor-pointer group">
      <div className="flex items-start justify-between gap-4 mb-2">
        <h4 className="text-[14px] font-bold text-[#111827] group-hover:text-[#7C3AED] transition-colors">{title}</h4>
        <span className={cn(
          "text-[11px] font-bold px-2 py-1 rounded-md shrink-0 border",
          type === "savings" ? "bg-purple-50 text-purple-600 border-purple-100" :
          type === "warning" ? "bg-yellow-50 text-yellow-600 border-yellow-100" :
          "bg-purple-50 text-purple-600 border-purple-100"
        )}>
          {impact}
        </span>
      </div>
      <p className="text-[13px] text-zinc-500 leading-relaxed font-medium">{desc}</p>
    </div>
  )
}

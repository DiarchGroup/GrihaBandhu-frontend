"use client";

import { useState } from "react";
import {
  Check, CreditCard, Clock, Lock, Landmark, Calculator, Download,
  Activity, ArrowRight, Coins, Receipt, Percent, FileText,
  TrendingUp, TrendingDown, ArrowUpRight, BarChart3, ShieldCheck,
  CheckCircle2, Server, Zap, Briefcase, FileSignature, Wallet, ChevronRight,
  Eye, HelpCircle, Loader2, Users, Search, MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { useQuery } from "@tanstack/react-query";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";

// ─── Sparkline Component ──────────────────────────────────────────────────
function Sparkline({ data, color = "#2B0A45" }: { data: number[]; color?: string; }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data.map((val, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 30 - ((val - min) / range) * 24;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width="60" height="30" className="overflow-visible" preserveAspectRatio="none">
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

const trustFeatures = [
  { icon: Lock, label: "256-Bit Bank Encryption" },
  { icon: ShieldCheck, label: "RERA Escrow Protected" },
  { icon: CheckCircle2, label: "PCI DSS Certified" },
  { icon: Activity, label: "Real-time Fraud Detection" },
  { icon: Zap, label: "Instant RTGS Settlement" }
];

export default function PaymentsEscrowPage() {
  const { projectId } = useProjectAccess();

  // Fetch real project details from backend
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const { data: payments } = useQuery({
    queryKey: ["project-payments", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, "payments"),
    enabled: !!projectId,
    retry: false,
  });

  const projectName = project && !isForbidden(project) ? (project.project?.projectName ?? project.project?.project_name ?? project.project?.name ?? project.projectName ?? project.project_name ?? project.name ?? "Loading...") : "Loading...";

  const [activeTab, setActiveTab] = useState("Escrow");
  const [isProcessing, setIsProcessing] = useState(false);

  const simulatePayment = () => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 2000);
  };

  return (
    <PermissionGate permission={PERMISSIONS.paymentView} title="Payments & Escrow">
      <div className="flex-1 flex flex-col overflow-hidden bg-[#FFFCF6] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/40 via-[#FFFCF6] to-[#FFFCF6] p-8 space-y-8 font-sans text-[#0D0B0E] animate-fadeIn select-none rounded-[24px] border border-black/[0.04] shadow-sm">

        {/* ── 1. HERO SECTION: Financial Command Center ─────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-8 justify-between items-start pt-4">
          {/* Left: Metadata */}
          <div className="space-y-4 max-w-xl">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                <span className="text-[10px] font-bold tracking-[0.2em] text-[#8F8A94] uppercase">Escrow Accounting</span>
              </div>
              <h1 className="font-serif text-[48px] md:text-[64px] tracking-[-0.04em] leading-[0.9] text-[#0D0B0E]">
                Payments & Escrow
              </h1>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2">
              <div>
                <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Project Name</p>
                <p className="font-medium text-[14px]">{projectName}</p>
              </div>
              <div>
                <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Contract Type</p>
                <p className="font-medium text-[14px]">Turnkey Built</p>
              </div>
              <div>
                <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Escrow Status</p>
                <p className="font-medium text-[14px] flex items-center gap-1 text-purple-600"><CheckCircle2 className="size-3.5" /> Secuyellow</p>
              </div>
              <div>
                <p className="text-[10px] text-[#8F8A94] uppercase tracking-widest font-bold mb-1">Last Updated</p>
                <p className="font-medium text-[14px] flex items-center gap-1.5"><Clock className="size-3.5 text-[#8F8A94]" /> Today, 9:41 AM</p>
              </div>
            </div>
          </div>

          {/* Right: Floating KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-2 gap-3 w-full lg:w-auto">
            {[
              { label: "Contract Value", value: "--", icon: Briefcase, change: "--" },
              { label: "Released Amount", value: "--", icon: Coins, change: "--" },
              { label: "Escrow Balance", value: "--", icon: Landmark, change: "--" },
              { label: "Payment Health", value: "--/100", icon: Activity, change: "--" },
            ].map((kpi, idx) => (
              <div key={idx} className="bg-white border border-[#ECE6DD] p-4 rounded-[20px] shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_30px_rgba(43,10,69,0.06)] hover:-translate-y-1 transition-all duration-400 group">
                <div className="flex justify-between items-start mb-2">
                  <span className="grid size-7 place-items-center rounded-full bg-[#FCFAF6] text-[#2B0A45] group-hover:bg-[#2B0A45] group-hover:text-[#D4A34A] transition-colors border border-[#ECE6DD]">
                    <kpi.icon className="size-3.5" />
                  </span>
                  <span className={cn("text-[9px] font-bold uppercase tracking-widest", kpi.change.includes("+") ? "text-purple-600" : "text-[#8F8A94]")}>{kpi.change}</span>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-0.5">{kpi.label}</p>
                <p className="font-serif text-[26px] tracking-[-0.02em] text-[#0D0B0E]">{kpi.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Enterprise Trust Ribbon */}
        <div
          className="relative overflow-hidden py-4 border-y border-[#ECE6DD] bg-white/50 backdrop-blur-sm rounded-[24px]"
          style={{ maskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)", WebkitMaskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)" }}
        >
          <style dangerouslySetInnerHTML={{
            __html: `
          @keyframes marquee {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee {
            animation: marquee 25s linear infinite;
          }
          .animate-marquee:hover {
            animation-play-state: paused;
          }
        `}} />
          <div className="flex whitespace-nowrap animate-marquee w-max">
            {/* We duplicate the items a few times to create a seamless infinite loop */}
            {[...trustFeatures, ...trustFeatures, ...trustFeatures, ...trustFeatures].map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2 group cursor-default px-10 shrink-0">
                <feat.icon className="size-4 text-[#A8A3AD] group-hover:text-[#2B0A45] transition-colors" />
                <span className="text-[11px] font-bold text-[#65606B] group-hover:text-[#0D0B0E] transition-colors">{feat.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── 2. ESCROW VAULT & ANALYTICS ──────────────────────────────────────── */}
        <div className="grid lg:grid-cols-3 gap-8">

          {/* Luxury Escrow Vault Visualization */}
          <div className="lg:col-span-2 bg-[#2B0A45] text-white rounded-[32px] p-8 shadow-xl relative overflow-hidden isolate">
            <div className="absolute -top-20 -right-20 size-60 bg-purple-500/20 rounded-full blur-3xl mix-blend-screen" />
            <div className="absolute -bottom-20 -left-20 size-60 bg-indigo-500/20 rounded-full blur-3xl mix-blend-screen" />

            <div className="flex justify-between items-start mb-10 relative z-10">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="size-4 text-[#D4A34A]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-purple-200">Escrow Vault Account</span>
                </div>
                <h2 className="font-serif text-[36px] leading-none tracking-tight !text-white">--</h2>
                <p className="text-[12px] text-purple-200 mt-2">Held securely in ICICI RERA designated account.</p>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-500/20 border border-purple-500/30 text-purple-300 rounded-full text-[10px] font-bold uppercase tracking-widest">
                  <CheckCircle2 className="size-3" /> Fully Funded
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 relative z-10">
              <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-[20px] p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-200 mb-1">Upcoming Release</p>
                <p className="font-medium text-[20px]">--</p>
                <div className="w-full h-1 bg-white/10 rounded-full mt-3 overflow-hidden"><div className="h-full bg-[#D4A34A] w-[0%]" /></div>
                <p className="text-[10px] text-purple-300 mt-2">Plinth Stage Completion</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-[20px] p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-200 mb-1">Total Released</p>
                <p className="font-medium text-[20px]">--</p>
                <div className="w-full h-1 bg-white/10 rounded-full mt-3 overflow-hidden"><div className="h-full bg-purple-400 w-[0%]" /></div>
                <p className="text-[10px] text-purple-300 mt-2">60% of total contract</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-[20px] p-5 flex flex-col justify-center items-center text-center">
                <Activity className="size-6 text-[#D4A34A] mb-2" />
                <p className="font-medium text-[13px]">View Audit Report</p>
                <p className="text-[10px] text-purple-200 mt-1">Generated by EY</p>
              </div>
            </div>
          </div>

          {/* AI Financial Intelligence */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm flex flex-col">
            <div className="flex items-center gap-2 mb-6">
              <div className="size-8 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center"><Zap className="size-4 text-[#D4A34A]" /></div>
              <h3 className="font-serif text-[22px] tracking-tight">AI Insights</h3>
            </div>

            <div className="space-y-5 flex-1">
              <div className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[20px]">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-800 mb-1">Cash Flow Pyellowiction</p>
                <p className="text-[13px] text-purple-900 font-medium leading-relaxed">No shortage expected. Current escrow balance covers next 3 milestones comfortably.</p>
              </div>
              <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-[20px]">
                <p className="text-[10px] font-bold uppercase tracking-widest text-yellow-800 mb-1">Material Inflation Risk</p>
                <p className="text-[13px] text-yellow-900 font-medium leading-relaxed">Steel prices rising. Consider pre-paying for structural steel to lock in rates and save ₹1.2L.</p>
              </div>
            </div>

            <button className="w-full h-11 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] text-[#0D0B0E] text-[12px] font-bold hover:bg-[#2B0A45] hover:text-white transition-all shadow-sm">
              Generate Financial Report
            </button>
          </div>

        </div>

        {/* ── 3. MILESTONE EXPERIENCE (Payment Journey) ─────────────────────────── */}
        <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-serif text-[28px] tracking-tight text-[#0D0B0E]">Payment Journey</h2>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-widest rounded-full border border-purple-100">2 Completed</span>
              <span className="px-3 py-1 bg-yellow-50 text-yellow-700 text-[10px] font-bold uppercase tracking-widest rounded-full border border-yellow-100">1 In Progress</span>
            </div>
          </div>

          <div className="relative">
            {/* Connecting Line */}
            <div className="absolute left-[27px] top-4 bottom-4 w-[2px] bg-zinc-100" />

            <div className="space-y-8">
              {[
                { status: "completed", title: "Advance & Mobilization", date: "12 May 2026", amount: "--", doc: "Mobilization_Receipt.pdf" },
                { status: "completed", title: "Foundation & Footing", date: "28 May 2026", amount: "--", doc: "Engineer_Signoff.pdf" },
                { status: "active", title: "Plinth Level Completion", date: "Est. 15 Jun 2026", amount: "--", doc: "Pending Inspection" },
                { status: "upcoming", title: "Ground Floor Slab", date: "Upcoming", amount: "--", doc: "Locked" },
              ].map((milestone, i) => (
                <div key={i} className="relative pl-16 group">
                  {/* Node */}
                  <div className={cn("absolute left-5 top-1.5 size-4 rounded-full border-2 z-10 bg-white transition-all",
                    milestone.status === "completed" ? "border-purple-500 bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]" :
                      milestone.status === "active" ? "border-yellow-500 shadow-[0_0_10px_rgba(234,179,8),0.5)]" :
                        "border-zinc-300"
                  )} />

                  <div className="bg-white border border-[#ECE6DD] rounded-[24px] p-5 shadow-sm group-hover:shadow-md group-hover:border-[#D0C9D6] transition-all duration-300 flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-1">Stage 0{i + 1} • {milestone.date}</p>
                      <h4 className={cn("font-serif text-[20px] leading-tight", milestone.status === "upcoming" ? "text-zinc-400" : "text-[#0D0B0E]")}>{milestone.title}</h4>
                      <div className="flex items-center gap-4 mt-3">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#65606B]">
                          <CheckCircle2 className={cn("size-3.5", milestone.status === "completed" ? "text-purple-500" : "text-zinc-300")} /> Engineer Sign-off
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#65606B]">
                          <FileSignature className={cn("size-3.5", milestone.status === "completed" ? "text-purple-500" : "text-zinc-300")} /> Invoice Verified
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className={cn("font-serif text-[24px] leading-none mb-2", milestone.status === "upcoming" ? "text-zinc-300" : "text-[#2B0A45]")}>{milestone.amount}</p>
                      <button className={cn("text-[11px] font-bold uppercase tracking-widest flex items-center gap-1 justify-end ml-auto",
                        milestone.status === "completed" ? "text-purple-600 hover:text-purple-700" : "text-[#8F8A94]"
                      )}>
                        {milestone.status === "completed" ? <><Download className="size-3" /> {milestone.doc}</> : milestone.doc}
                      </button>
                    </div>

                    {milestone.status === "active" && (
                      <div className="ml-6 shrink-0">
                        <button onClick={simulatePayment} disabled={isProcessing} className="h-11 px-6 rounded-full bg-[#2B0A45] hover:bg-[#3d0f61] text-white text-[12px] font-bold transition-all shadow-sm flex items-center justify-center gap-2">
                          {isProcessing ? <Loader2 className="size-4 animate-spin" /> : "Approve & Release"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── 4. PREMIUM PAYMENT METHODS ────────────────────────────────────────── */}
        <div>
          <h2 className="font-serif text-[28px] tracking-tight text-[#0D0B0E] mb-6">Supported Payment Methods</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { name: "NEFT / RTGS", icon: Landmark, time: "Instant / 2hrs", fee: "Zero Fee", recommended: true },
              { name: "Corporate UPI", icon: Zap, time: "Instant", fee: "Zero Fee", recommended: false },
              { name: "Net Banking", icon: Server, time: "Instant", fee: "₹15 per tx", recommended: false },
              { name: "Home Loan EMI", icon: Briefcase, time: "Pre-approved", fee: "Zero Fee", recommended: true }
            ].map((method, idx) => (
              <div key={idx} className="bg-white border border-[#ECE6DD] rounded-[24px] p-5 shadow-sm hover:shadow-[0_10px_30px_rgba(0,0,0,0.04)] hover:-translate-y-1 hover:border-[#2B0A45]/30 transition-all cursor-pointer relative overflow-hidden group">
                {method.recommended && (
                  <div className="absolute top-0 right-0 bg-[#2B0A45] text-[#D4A34A] text-[8px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-xl">Preferyellow</div>
                )}
                <div className="size-12 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center mb-4 group-hover:bg-[#2B0A45] group-hover:text-white transition-colors text-[#0D0B0E]">
                  <method.icon className="size-5" />
                </div>
                <p className="font-medium text-[15px] text-[#0D0B0E] mb-1">{method.name}</p>
                <p className="text-[11px] text-[#8F8A94] flex items-center gap-1.5"><Clock className="size-3" /> {method.time}</p>
                <div className="mt-4 pt-4 border-t border-[#ECE6DD] flex justify-between items-center text-[11px] font-bold">
                  <span className="text-[#A8A3AD] uppercase tracking-widest">{method.fee}</span>
                  <ArrowRight className="size-3.5 text-[#2B0A45] opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── 5. CASH FLOW ANALYTICS & INVOICE CENTER ───────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-8">

          {/* Cash Flow Analytics */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-serif text-[22px] tracking-tight">Cash Flow</h3>
              <select className="bg-[#FCFAF6] border border-[#ECE6DD] rounded-full px-3 py-1.5 text-[11px] font-bold text-[#0D0B0E] outline-none"><option>Last 6 Months</option></select>
            </div>

            <div className="flex items-end justify-between gap-3 h-48 mb-6 relative">
              {/* Guide lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                <div className="w-full h-px bg-[#8F8A94]" />
                <div className="w-full h-px bg-[#8F8A94]" />
                <div className="w-full h-px bg-[#8F8A94]" />
                <div className="w-full h-px bg-[#8F8A94]" />
              </div>

              {/* Bars */}
              {[
                { in: 60, out: 40 },
                { in: 80, out: 50 },
                { in: 40, out: 60 },
                { in: 90, out: 30 },
                { in: 50, out: 40 },
                { in: 75, out: 55 }
              ].map((m, i) => (
                <div key={i} className="flex-1 flex gap-1 items-end h-full group">
                  <div className="w-1/2 bg-purple-100 rounded-t-lg group-hover:bg-purple-200 transition-colors relative" style={{ height: `${m.in}%` }} />
                  <div className="w-1/2 bg-purple-100 rounded-t-lg group-hover:bg-purple-200 transition-colors relative" style={{ height: `${m.out}%` }} />
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-6">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#8F8A94] uppercase tracking-widest"><span className="size-2.5 rounded-sm bg-purple-200" /> Inflow</div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#8F8A94] uppercase tracking-widest"><span className="size-2.5 rounded-sm bg-purple-200" /> Outflow</div>
            </div>
          </div>

          {/* Invoice Center */}
          <div className="bg-white border border-[#ECE6DD] rounded-[32px] p-8 shadow-sm overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-[22px] tracking-tight">Recent Invoices</h3>
              <button className="text-[11px] font-bold text-[#2B0A45] uppercase tracking-widest hover:underline">View All</button>
            </div>

            <div className="flex-1 space-y-4">
              {[
                { id: "INV-2026-089", vendor: "UltraTech Cement", amt: "--", status: "Paid", color: "text-purple-600 bg-purple-50" },
                { id: "INV-2026-090", vendor: "Studio Axis", amt: "--", status: "Paid", color: "text-purple-600 bg-purple-50" },
                { id: "INV-2026-091", vendor: "Tata Tiscon", amt: "--", status: "Pending", color: "text-yellow-600 bg-yellow-50" },
                { id: "INV-2026-092", vendor: "Ranchi Mining", amt: "--", status: "Processing", color: "text-yellow-600 bg-yellow-50" }
              ].map((inv, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-[16px] hover:bg-[#FCFAF6] transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="size-10 rounded-full bg-zinc-100 flex items-center justify-center text-[#8F8A94] group-hover:bg-white group-hover:shadow-sm transition-all">
                      <Receipt className="size-4" />
                    </div>
                    <div>
                      <p className="font-medium text-[13px] text-[#0D0B0E] mb-0.5">{inv.vendor}</p>
                      <p className="text-[11px] text-[#8F8A94] font-mono">{inv.id}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-[13px] text-[#0D0B0E] mb-0.5">{inv.amt}</p>
                    <span className={cn("text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md", inv.color)}>{inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </PermissionGate>
  );
}

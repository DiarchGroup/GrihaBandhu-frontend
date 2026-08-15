"use client";

import React, { useMemo } from "react";
import { BarChart3, Layout, Shield, Home, Lightbulb, AlertTriangle, FileText, CheckCircle2, IndianRupee } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlannerPlan, PlannerRoom } from "../lib/api";
import { PLANNER_STEPS, FIELD_LABELS } from "../lib/planner-steps";
import type { PlannerAnswers } from "../lib/planner-machine";

export function PlanSummary({ 
  plan, 
  answers,
  children,
  ...props 
}: { 
  plan: PlannerPlan; 
  answers?: PlannerAnswers;
  children?: React.ReactNode;
  [key: string]: any;
}) {
  const byFloor = useMemo(() => {
    const map = new Map<string, PlannerRoom[]>();
    for (const room of plan.rooms) {
      const f = room.floor || "General";
      const arr = map.get(f) ?? [];
      arr.push(room);
      map.set(f, arr);
    }
    return Array.from(map.entries());
  }, [plan.rooms]);

  const insights = useMemo(() => {
    const allText = `${plan.extraInfo || ""} \n ${plan.nextStep || ""}`;
    return allText.split('\n').map(l => l.replace(/^[-*•]\s*/, '').trim()).filter(l => l.length > 0);
  }, [plan.extraInfo, plan.nextStep]);
  
  // Extract summary points into cards if possible
  const summaryPoints = useMemo(() => {
    if (!plan.summary) return [];
    return plan.summary.split('\n').map(l => l.trim()).filter(l => l.length > 20).slice(0, 4);
  }, [plan.summary]);

  return (
    <div className="space-y-12 animate-fadeIn text-white w-full max-w-[1400px] mx-auto">
      
      {/* 1. Header & Context */}
      <div className="flex flex-col items-center text-center">
        <h2 className="font-[Canela,serif] text-[36px] sm:text-[48px] text-white leading-tight mb-2">
          Home Plan
        </h2>
        
        {/* Render User Requirements (Answers) */}
        {answers && (
          <div className="flex flex-wrap justify-center gap-2 max-w-3xl mb-4 mt-2">
            {PLANNER_STEPS.map((step) => {
              const value = answers[step.id];
              if (value === undefined) return null;

              let displayValue = "";
              if (Array.isArray(value)) {
                displayValue = value.length > 0 ? value.join(", ") : "None";
              } else {
                const option = 'options' in step ? step.options?.find((o: any) => o.value === value || String(o.value) === String(value)) : undefined;
                displayValue = option ? option.label : String(value);
              }

              return (
                <div 
                  key={step.id}
                  className="bg-white/5 border border-white/10 rounded-full px-3 py-1 flex items-center gap-1.5"
                >
                  <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider">{FIELD_LABELS[step.id]}:</span>
                  <span className="text-[12px] font-semibold text-white/90">{displayValue}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#C9A24D] uppercase tracking-widest font-mono mt-4 border-t border-white/10 pt-4 px-8">
          <span>{plan.floors?.length || 1} Floors</span>
          <span className="text-white/20">•</span>
          <span>{plan.rooms?.length || 0} Spaces</span>
        </div>
      </div>

      {/* 2. LARGE FLOOR PLAN (Injected via children which holds DrawingGallery) */}
      <div className="w-full">
        {children}
      </div>

      {/* 3. Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col items-center p-6 bg-[#121214]/60 border border-white/5 rounded-2xl">
          <IndianRupee className="size-6 text-[#C9A24D] mb-3" />
          <span className="text-[24px] font-bold tracking-tight text-white mb-1">{plan.estimatedCost || "TBD"}</span>
          <span className="text-[12px] font-medium text-white/40 uppercase tracking-widest">Estimated</span>
        </div>
        <div className="flex flex-col items-center p-6 bg-[#121214]/60 border border-white/5 rounded-2xl">
          <Layout className="size-6 text-[#C9A24D] mb-3" />
          <span className="text-[24px] font-bold tracking-tight text-white mb-1">{plan.rooms.length}</span>
          <span className="text-[12px] font-medium text-white/40 uppercase tracking-widest">Spaces</span>
        </div>
        <div className="flex flex-col items-center p-6 bg-[#121214]/60 border border-white/5 rounded-2xl">
          <Shield className="size-6 text-[#C9A24D] mb-3" />
          <span className="text-[24px] font-bold tracking-tight text-white mb-1">{plan.vastuScore || "N/A"}</span>
          <span className="text-[12px] font-medium text-white/40 uppercase tracking-widest">Vastu</span>
        </div>
      </div>

      {/* 4. Design Insights */}
      {summaryPoints.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-[18px] font-bold text-white tracking-tight">Design Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summaryPoints.map((point, i) => (
              <div key={i} className="p-5 rounded-2xl bg-[#121214]/40 border border-white/5 hover:border-[#C9A24D]/30 transition-colors">
                <p className="text-[14px] text-white/70 leading-relaxed font-medium">{point.replace(/^[-*•]\s*/, '')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Spaces (Compact Schedule) */}
      {byFloor.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-[18px] font-bold text-white tracking-tight">Spaces</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {byFloor.map(([floor, rooms]) => (
              <div key={floor} className="flex flex-col bg-[#121214]/60 rounded-2xl border border-white/5 overflow-hidden">
                <div className="px-5 py-3 border-b border-white/5 bg-[#161618]">
                  <span className="text-[12px] font-bold text-[#C9A24D] uppercase tracking-widest">{floor}</span>
                </div>
                <div className="p-3 flex flex-col gap-1">
                  {rooms.map((room, i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/5 transition-colors">
                      <span className="text-[14px] font-medium text-white/90">{room.name || "Room"}</span>
                      {room.size && <span className="text-[12px] font-mono text-white/40">{room.size}</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Recommendations */}
      {insights.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-[18px] font-bold text-white tracking-tight">Recommendations</h3>
          <div className="bg-[#121214]/60 rounded-2xl border border-white/5 p-6 sm:p-8">
            <ul className="space-y-4">
              {insights.map((insight, i) => (
                <li key={i} className="flex items-start gap-4">
                  <span className="flex items-center justify-center size-6 shrink-0 rounded-full bg-white/5 text-[#C9A24D] text-[12px] font-bold font-mono">
                    {i + 1}
                  </span>
                  <p className="text-[14px] sm:text-[15px] text-white/80 leading-relaxed font-medium mt-0.5">
                    {insight}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

    </div>
  );
}

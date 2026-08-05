"use client";

import { Home, Activity } from "lucide-react";
import { inr, type ProjectModel } from "./data";
import { Card, InfoRow, MetricRow } from "./shared";

export default function OverviewTab({
  m,
  canViewPayments,
}: {
  m: ProjectModel;
  canViewPayments: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 h-full">
      <Card title="Project Information" icon={<Home className="size-4" strokeWidth={1.5} />}>
        <div>
          <InfoRow label="Project Name" value={m.name} strong />
          <InfoRow label="Customer" value={m.customer} strong />
          <InfoRow label="Location" value={m.location} strong />
          <InfoRow label="Status" value={m.status} strong />
          <InfoRow label="Latest Update" value={m.alert} wrap />
          <InfoRow label="Last Updated" value={m.lastUpdated} />
        </div>
      </Card>

      <Card title="Project Health" icon={<Activity className="size-4" strokeWidth={1.5} />}>
        <div>
          <MetricRow label="Timeline">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold text-[#111827] w-10">--</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ECE6DD]">
                <span className="block h-full rounded-full bg-[#2B0A45]" style={{ width: `0%` }} />
              </span>
            </div>
          </MetricRow>
          
          <MetricRow label="Budget">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold text-[#111827] w-10">--</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ECE6DD]">
                <span className="block h-full rounded-full bg-[#D4A34A]" style={{ width: `0%` }} />
              </span>
            </div>
          </MetricRow>

          <MetricRow label="Quality">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold text-[#111827] w-10">--</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ECE6DD]">
                <span className="block h-full rounded-full bg-[#2B0A45]" style={{ width: `0%` }} />
              </span>
            </div>
          </MetricRow>

          <MetricRow label="Safety">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold text-[#111827] w-10">--</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ECE6DD]">
                <span className="block h-full rounded-full bg-[#D4A34A]" style={{ width: `0%` }} />
              </span>
            </div>
          </MetricRow>

          <MetricRow label="Overall Progress">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold text-[#111827] w-10">--</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ECE6DD]">
                <span className="block h-full rounded-full bg-[#2B0A45]" style={{ width: `0%` }} />
              </span>
            </div>
          </MetricRow>
          {canViewPayments && m.budgetRemaining !== null && (
            <div className="flex flex-col items-center justify-between bg-purple-50 px-5 py-4 mt-4 -mx-2 rounded-[20px] border border-purple-100 sm:flex-row gap-2">
              <span className="text-[11px] uppercase tracking-widest font-bold text-purple-900">Budget Remaining</span>
              <span className="text-[16px] font-serif text-purple-700">{inr(m.budgetRemaining)}</span>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

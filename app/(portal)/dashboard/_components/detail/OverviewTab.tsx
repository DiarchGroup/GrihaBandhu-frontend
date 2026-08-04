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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card title="Project Information" icon={<Home className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} />}>
        <dl className="divide-y divide-[var(--lux-line)]">
          <InfoRow label="Project Name" value={m.name} strong />
          <InfoRow label="Project ID" value={m.projectId} strong />
          <InfoRow label="Customer" value={m.customer} strong />
          <InfoRow label="Location" value={m.location} strong />
          <InfoRow label="Status" value={m.status} strong />
          <InfoRow label="Latest Update" value={m.alert} wrap />
          <InfoRow label="Last Updated" value={m.lastUpdated} />
        </dl>
      </Card>

      <Card title="Key Metrics" icon={<Activity className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} />}>
        <dl className="divide-y divide-[var(--lux-line)]">
          {m.progress !== null && (
            <MetricRow label="Progress">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-medium text-[var(--lux-deep)]">{m.progress}%</span>
                <span className="h-1.5 w-28 overflow-hidden rounded-full bg-[var(--lux-ivory)]">
                  <span className="block h-full rounded-full bg-[var(--lux-gold)]" style={{ width: `${m.progress}%` }} />
                </span>
              </div>
            </MetricRow>
          )}
          {m.daysOnSite !== null && (
            <MetricRow label="Days on Site">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">
                {m.daysOnSite} <span className="font-normal text-[var(--lux-moss)] opacity-80">days</span>
              </span>
            </MetricRow>
          )}
          {m.daysLeft !== null && (
            <MetricRow label="Days Left">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">
                {m.daysLeft} <span className="font-normal text-[var(--lux-moss)] opacity-80">days</span>
              </span>
            </MetricRow>
          )}
          {/* Money rows only for callers who can see payments. */}
          {canViewPayments && m.amountPaid !== null && (
            <MetricRow label="Amount Paid">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{inr(m.amountPaid)}</span>
            </MetricRow>
          )}
          {canViewPayments && m.totalBudget !== null && (
            <MetricRow label="Total Budget">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{inr(m.totalBudget)}</span>
            </MetricRow>
          )}
          {m.liveCameraCount !== null && (
            <MetricRow label="Live Cameras">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{m.liveCameraCount}</span>
            </MetricRow>
          )}
          {m.materialsCatalogCount !== null && (
            <MetricRow label="Materials Catalog">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{m.materialsCatalogCount}</span>
            </MetricRow>
          )}
          {canViewPayments && m.budgetRemaining !== null && (
            <div className="flex items-center justify-between bg-[var(--lux-paper)] px-4 py-3 -mx-4 rounded-[8px]">
              <span className="text-[13px] font-medium text-[var(--lux-moss)]">Budget Remaining</span>
              <span className="text-[13px] font-semibold text-[var(--lux-deep)]">{inr(m.budgetRemaining)}</span>
            </div>
          )}
        </dl>
      </Card>
    </div>
  );
}

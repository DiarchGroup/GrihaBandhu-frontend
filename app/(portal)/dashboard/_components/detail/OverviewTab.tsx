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
          {/* The id is an opaque slug; the name is what identifies the project. */}
          <InfoRow label="Project Name" value={m.name} strong />
          <InfoRow label="Customer" value={m.customer} strong />
          <InfoRow label="Location" value={m.location} strong />
          <InfoRow label="Status" value={m.status} strong />
          <InfoRow label="Latest Update" value={m.alert} wrap />
          <InfoRow label="Last Updated" value={m.lastUpdated} />
          {/* Counts describe the project's setup, not its progress. */}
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
        </dl>
      </Card>

      <Card title="Key Metrics" icon={<Activity className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} />}>
        <dl className="divide-y divide-[var(--lux-line)]">
          {/* The payload carries one progressPercent, not a series, so this is a
              gauge rather than a trend line — a line graph would need history the
              backend doesn't send. */}
          {m.progress !== null && (
            <div className="py-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-[var(--lux-moss)] opacity-80">Progress</span>
                <span
                  className="text-[22px] leading-none tracking-[-0.04em] text-[var(--lux-deep)]"
                  style={{ fontFamily: "Canela, Georgia, serif", fontWeight: 400 }}
                >
                  {m.progress}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--lux-ivory)]">
                <div
                  className="h-full rounded-full bg-[var(--lux-gold)] transition-[width] duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, m.progress))}%` }}
                  role="progressbar"
                  aria-valuenow={m.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Project progress"
                />
              </div>
            </div>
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

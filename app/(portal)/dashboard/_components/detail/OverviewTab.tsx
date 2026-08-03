"use client";

import { useState } from "react";
import { Home, Activity, UserPlus, ChevronDown, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inr, type ProjectModel } from "./data";
import { Card, InfoRow, MetricRow, Avatar } from "./shared";

export default function OverviewTab({ m }: { m: ProjectModel }) {
  const [showAllPeople, setShowAllPeople] = useState(false);
  const visiblePeople = showAllPeople ? m.team : m.team.slice(0, 5);

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Project Information" icon={<Home className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} />}>
          <dl className="divide-y divide-[var(--lux-line)]">
            <InfoRow label="Project Name" value={m.name} strong />
            <InfoRow label="Project ID" value={m.projectId} strong />
            <InfoRow label="Customer" value={m.customer} strong />
            <InfoRow label="Organization" value={m.organization} strong />
            <InfoRow label="Location" value={m.location} strong />
            <InfoRow label="Start Date" value={m.startDate} />
            <InfoRow label="Expected End Date" value={m.endDate} />
            <InfoRow label="Description" value={m.description} wrap />
          </dl>
        </Card>

        <Card title="Key Metrics" icon={<Activity className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} />}>
          <dl className="divide-y divide-[var(--lux-line)]">
            <MetricRow label="Progress">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-medium text-[var(--lux-deep)]">{m.progress}%</span>
                <span className="h-1.5 w-28 overflow-hidden rounded-full bg-[var(--lux-ivory)]">
                  <span className="block h-full rounded-full bg-[var(--lux-gold)]" style={{ width: `${m.progress}%` }} />
                </span>
              </div>
            </MetricRow>
            <MetricRow label="Days on Site">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{m.daysOnSite} <span className="font-normal text-[var(--lux-moss)] opacity-80">days</span></span>
            </MetricRow>
            <MetricRow label="Days Left">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{m.daysLeft} <span className="font-normal text-[var(--lux-moss)] opacity-80">days</span></span>
            </MetricRow>
            <MetricRow label="Amount Paid">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{inr(m.amountPaid)}</span>
            </MetricRow>
            <MetricRow label="Total Budget">
              <span className="text-[13px] font-medium text-[var(--lux-deep)]">{inr(m.totalBudget)}</span>
            </MetricRow>
            <div className="flex items-center justify-between bg-[var(--lux-paper)] px-4 py-3 -mx-4 rounded-[8px]">
              <span className="text-[13px] font-medium text-[var(--lux-moss)]">Pending Amount</span>
              <span className="text-[13px] font-semibold text-[var(--lux-deep)]">{inr(m.pending)}</span>
            </div>
          </dl>
        </Card>
      </div>

      <section className="mt-6 rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
        <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--lux-line)]">
          <h2 className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--lux-deep)]">
            <UserPlus className="size-4 text-[var(--lux-moss)]" strokeWidth={1.5} /> People &amp; Roles
          </h2>
          <Button
            type="button"
            onClick={() => alert("Invite user — wire this to your invite flow.")}
            className="h-9 gap-2 rounded-[10px] bg-[var(--lux-ink)] px-4 text-[13px] font-medium text-white hover:opacity-90 cursor-pointer transition-opacity"
          >
            <UserPlus className="size-4" strokeWidth={1.8} /> Invite User
          </Button>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="text-[12px] font-semibold uppercase tracking-wider text-[var(--lux-moss)] opacity-70 border-b border-[var(--lux-line)]">
                <th className="px-6 py-4">Role</th>
                <th className="px-3 py-4">Name</th>
                <th className="px-3 py-4">Email</th>
                <th className="px-3 py-4">Phone</th>
                <th className="px-6 py-4 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lux-line)]">
              {visiblePeople.map((person, i) => (
                <tr key={i} className="text-[13px] hover:bg-[var(--lux-paper)] transition-colors">
                  <td className="px-6 py-3.5">
                    <span className="inline-flex items-center gap-3">
                      <Avatar name={person.name} i={i} />
                      <span className="font-medium text-[var(--lux-deep)]">{person.role}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3.5 font-medium text-[var(--lux-deep)]">{person.name}</td>
                  <td className="px-3 py-3.5 text-[var(--lux-moss)] opacity-80">{person.email}</td>
                  <td className="px-3 py-3.5 text-[var(--lux-moss)] opacity-80">{person.phone}</td>
                  <td className="px-6 py-3.5 text-right">
                    <button type="button" aria-label="Row actions" className="grid size-8 place-items-center rounded-md text-[var(--lux-moss)] opacity-60 hover:bg-[var(--lux-line)] hover:opacity-100 transition-colors cursor-pointer ml-auto">
                      <MoreVertical className="size-4" strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="border-t border-[var(--lux-line)] py-3 text-center bg-[var(--lux-paper)]">
          <button
            type="button"
            onClick={() => setShowAllPeople((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--lux-moss)] hover:text-[var(--lux-deep)] transition-colors cursor-pointer"
          >
            {showAllPeople ? "Show Less" : `View All (${m.team.length})`}
            <ChevronDown className={`size-4 transition-transform ${showAllPeople ? "rotate-180" : ""}`} />
          </button>
        </footer>
      </section>
    </>
  );
}

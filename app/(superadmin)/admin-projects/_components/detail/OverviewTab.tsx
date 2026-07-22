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
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Project Information" icon={<Home className="size-4 text-[#2E6BD6]" strokeWidth={1.75} />}>
          <dl className="divide-y divide-[#F1F2F4]">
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

        <Card title="Key Metrics" icon={<Activity className="size-4 text-[#2E6BD6]" strokeWidth={1.75} />}>
          <dl className="divide-y divide-[#F1F2F4]">
            <MetricRow label="Progress">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-bold text-[#111111]">{m.progress}%</span>
                <span className="h-1.5 w-28 overflow-hidden rounded-full bg-[#EDEEF1]">
                  <span className="block h-full rounded-full bg-[#2E6BD6]" style={{ width: `${m.progress}%` }} />
                </span>
              </div>
            </MetricRow>
            <MetricRow label="Days on Site">
              <span className="text-[13px] font-bold text-[#111111]">{m.daysOnSite} <span className="font-medium text-[#9CA3AF]">days</span></span>
            </MetricRow>
            <MetricRow label="Days Left">
              <span className="text-[13px] font-bold text-[#111111]">{m.daysLeft} <span className="font-medium text-[#9CA3AF]">days</span></span>
            </MetricRow>
            <MetricRow label="Amount Paid">
              <span className="text-[13px] font-bold text-[#111111]">{inr(m.amountPaid)}</span>
            </MetricRow>
            <MetricRow label="Total Budget">
              <span className="text-[13px] font-bold text-[#111111]">{inr(m.totalBudget)}</span>
            </MetricRow>
            <div className="flex items-center justify-between bg-[#FEF6E7] px-4 py-3 -mx-4 rounded-sm">
              <span className="text-[13px] font-semibold text-[#92590B]">Pending Amount</span>
              <span className="text-[13px] font-bold text-[#92590B]">{inr(m.pending)}</span>
            </div>
          </dl>
        </Card>
      </div>

      <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-[#F0F1F3]">
          <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-[#111111]">
            <UserPlus className="size-4 text-[#2E6BD6]" strokeWidth={1.75} /> People &amp; Roles
          </h2>
          <Button
            type="button"
            onClick={() => alert("Invite user — wire this to your invite flow.")}
            className="h-9 gap-2 rounded-md bg-[#2E6BD6] px-4 text-[13px] font-semibold text-white hover:bg-[#2559B8] cursor-pointer"
          >
            <UserPlus className="size-4" strokeWidth={2} /> Invite User
          </Button>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="text-[12px] font-semibold uppercase tracking-wide text-[#9CA3AF] border-b border-[#F0F1F3]">
                <th className="px-5 py-3">Role</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Phone</th>
                <th className="px-5 py-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2F4]">
              {visiblePeople.map((person, i) => (
                <tr key={i} className="text-[13px] hover:bg-[#FAFBFC] transition-colors">
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2.5">
                      <Avatar name={person.name} i={i} />
                      <span className="font-semibold text-[#111111]">{person.role}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3.5 font-semibold text-[#111111]">{person.name}</td>
                  <td className="px-3 py-3.5 text-[#2E6BD6]">{person.email}</td>
                  <td className="px-3 py-3.5 text-[#6B7280]">{person.phone}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button type="button" aria-label="Row actions" className="grid size-7 place-items-center rounded-sm text-[#9CA3AF] hover:bg-[#F0F1F3] hover:text-[#374151] transition-colors cursor-pointer ml-auto">
                      <MoreVertical className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="border-t border-[#F0F1F3] py-3 text-center">
          <button
            type="button"
            onClick={() => setShowAllPeople((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#374151] hover:text-[#111111] transition-colors cursor-pointer"
          >
            {showAllPeople ? "Show Less" : `View All (${m.team.length})`}
            <ChevronDown className={`size-4 transition-transform ${showAllPeople ? "rotate-180" : ""}`} />
          </button>
        </footer>
      </section>
    </>
  );
}

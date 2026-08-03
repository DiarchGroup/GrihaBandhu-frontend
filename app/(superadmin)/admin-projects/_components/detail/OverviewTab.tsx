"use client";

import { useState } from "react";
import {
  Home, Activity, UserPlus, ChevronDown, Search,
  Briefcase, Hash, User, Building2, MapPin, CalendarDays, CalendarCheck, AlertCircle,
} from "lucide-react";
import { inr, mapThumbnail, type ProjectModel } from "./data";
import { Card, Panel, InfoRow, GoldButton } from "./shared";

export default function OverviewTab({ m }: { m: ProjectModel }) {
  const [showAllPeople, setShowAllPeople] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState("");

  const q = peopleQuery.trim().toLowerCase();
  const matched = q
    ? m.team.filter((p) => [p.role, p.name, p.email].some((v) => v.toLowerCase().includes(q)))
    : m.team;
  const visiblePeople = showAllPeople ? matched : matched.slice(0, 5);

  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          title="Project Information"
          subtitle="Overview and key details of the project"
          icon={<Home className="size-4" strokeWidth={1.75} />}
        >
          <Panel className="px-2 py-2">
            {/* Two columns split by a hairline; rows split by another. */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x sm:divide-white/[0.06]">
              <InfoRow label="Project Name" value={m.name} icon={<Briefcase className="size-4" strokeWidth={1.75} />} />
              <InfoRow label="Project ID" value={m.projectId} icon={<Hash className="size-4" strokeWidth={1.75} />} />
            </dl>
            <div className="mx-3 h-px bg-white/[0.06]" />
            <dl className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x sm:divide-white/[0.06]">
              <InfoRow label="Customer" value={m.customer} icon={<User className="size-4" strokeWidth={1.75} />} />
              <InfoRow label="Organization" value={m.organization} icon={<Building2 className="size-4" strokeWidth={1.75} />} />
            </dl>
            <div className="mx-3 h-px bg-white/[0.06]" />

            {/* Location spans the full width and carries the map thumbnail. */}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-[#C9A24D]">
                <MapPin className="size-4" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <dt className="text-[12px] text-white/50">Location</dt>
                <dd className="mt-1 font-[Canela,serif] text-[14px] font-bold text-white!">{m.location}</dd>
              </span>
              <img
                src={mapThumbnail(m.location)}
                alt=""
                aria-hidden
                className="h-12 w-24 shrink-0 rounded-lg border border-white/[0.08] object-cover"
              />
            </div>
          </Panel>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2 text-[12px] text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" strokeWidth={1.75} />
              Start Date :- <span className="font-semibold text-white/85">{m.startDate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck className="size-3.5" strokeWidth={1.75} />
              Expected Date :- <span className="font-semibold text-white/85">{m.endDate}</span>
            </span>
          </div>
        </Card>

        <Card title="Key metrics" icon={<Activity className="size-4" strokeWidth={1.75} />}>
          <Panel className="flex items-center gap-4 px-4 py-3.5">
            <span className="shrink-0 leading-tight">
              <span className="block text-[12px] text-white/50">Progress</span>
              <span className="mt-0.5 block text-[14px] font-bold text-white">{m.progress}%</span>
            </span>
            <ProgressMeter percent={m.progress} status={m.status} />
          </Panel>

          <div className="mt-3 grid grid-cols-2 divide-x divide-white/[0.06]">
            <div className="px-4 py-1">
              <p className="text-[12px] text-white/50">Days on site</p>
              <p className="mt-1 text-[15px] font-bold text-white">
                {m.daysOnSite} <span className="text-[11px] font-medium text-white/40">Days</span>
              </p>
            </div>
            <div className="px-4 py-1">
              <p className="text-[12px] text-white/50">Days left</p>
              <p className="mt-1 text-[15px] font-bold text-white">
                {m.daysLeft} <span className="text-[11px] font-medium text-white/40">Days</span>
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            <Panel className="flex items-center justify-between px-4 py-3.5">
              <span className="inline-flex items-center gap-2.5 text-[12.5px] text-white/70">
                <Wallet2 /> Amount paid
              </span>
              <span className="text-[13px] font-bold text-white">{inr(m.amountPaid)}</span>
            </Panel>
            <Panel className="flex items-center justify-between px-4 py-3.5">
              <span className="inline-flex items-center gap-2.5 text-[12.5px] text-white/70">
                <Rupee /> Total Budget
              </span>
              <span className="text-[13px] font-bold text-white">{inr(m.totalBudget)}</span>
            </Panel>
            <div className="flex items-center justify-between rounded-xl border border-[#C9A24D]/40 bg-[#C9A24D]/[0.06] px-4 py-3.5">
              <span className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-[#C9A24D]">
                <AlertCircle className="size-4" strokeWidth={1.75} /> Pending Amount
              </span>
              <span className="text-[13px] font-bold text-[#C9A24D]">{inr(m.pending)}</span>
            </div>
          </div>
        </Card>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)]">
        <header className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-[Canela,serif] text-[15px] font-bold text-white!">People &amp; Roles</h2>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-white/35" />
              <input
                value={peopleQuery}
                onChange={(e) => setPeopleQuery(e.target.value)}
                placeholder="Search projects by name, properties"
                className="h-10 w-[260px] rounded-full border border-white/[0.09] bg-[#161514] pl-10 pr-4 text-[12.5px] text-white outline-none transition-colors placeholder:text-white/40 focus:border-[#C9A24D]/50"
              />
            </div>
            <GoldButton onClick={() => alert("Invite user — wire this to your invite flow.")}>
              <UserPlus className="size-3.5" strokeWidth={2} /> Invite User
            </GoldButton>
          </div>
        </header>

        {/* Height follows the data — the collapsed 5 rows and the expanded full
            team both fit without an inner scrollbar; the cap only bites on
            unusually large teams. */}
        <div className="no-scrollbar max-h-[620px] overflow-auto px-4 pb-4">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12px] font-semibold text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Role name</Th>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone number</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {visiblePeople.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[13px] text-white/45">
                    No people match your search.
                  </td>
                </tr>
              ) : (
                visiblePeople.map((person, i) => {
                  const cell = rowCell(i);
                  return (
                    <tr key={`${person.email}-${i}`} className="group text-[12.5px]">
                      <Td className={`${cell} pl-5 font-medium text-white`}>{person.role}</Td>
                      <Td className={`${cell} text-white/85`}>{person.name}</Td>
                      <Td className={`${cell} text-white/70`}>{person.email}</Td>
                      <Td className={`${cell} text-white/85`}>{person.phone}</Td>
                      <Td className={`${cell} pr-5`}>
                        <PersonActions name={person.name} />
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Always rendered (just emptied when there's nothing to expand) so the
            card's height doesn't jump as search results cross the 5-row mark. */}
        <footer className="flex h-11 items-center justify-center">
          {matched.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllPeople((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white/70 transition-colors hover:text-white cursor-pointer"
            >
              {showAllPeople ? "Show Less" : `View All (${matched.length})`}
              <ChevronDown className={`size-4 transition-transform ${showAllPeople ? "rotate-180" : ""}`} />
            </button>
          )}
        </footer>
      </section>
    </>
  );
}

// Progress rail with the status bubble pinned above the fill's leading edge.
function ProgressMeter({ percent, status }: { percent: number; status: string }) {
  const pct = Math.min(100, Math.max(0, percent));
  return (
    <div className="relative min-w-0 flex-1 pt-7">
      <span
        className="absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1F1E1C] px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.09]"
        style={{ left: `${pct}%` }}
      >
        <span className="mr-1 inline-block size-1.5 rounded-full bg-[#22C55E] align-middle" />
        {status}
      </span>
      <span className="block h-2 overflow-hidden rounded-full bg-white/[0.09]">
        <span className="block h-full rounded-full bg-[#F97316]" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

// No rules between rows — the zebra stripe alone separates them. It sits on the
// cells: border-separate won't paint a background set on <tr>.
function rowCell(i: number) {
  return `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.025]" : ""}`;
}

function PersonActions({ name }: { name: string }) {
  return (
    <span className="flex items-center justify-center gap-0.5">
      <button type="button" aria-label={`View ${name}`} title="View" className="p-1 transition-colors hover:opacity-75 cursor-pointer">
        <EyeGlyph />
      </button>
      <button type="button" aria-label={`Edit ${name}`} title="Edit" className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer">
        <PencilGlyph />
      </button>
      <button type="button" aria-label={`Remove ${name}`} title="Remove" className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer">
        <TrashGlyph />
      </button>
    </span>
  );
}

function EyeGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4 text-purple-500">
      <path d="M1.5 10S4.7 4.6 10 4.6 18.5 10 18.5 10 15.3 15.4 10 15.4 1.5 10 1.5 10Z" />
      <circle cx="10" cy="10" r="2.6" />
    </svg>
  );
}
function PencilGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M13.5 3.2a1.9 1.9 0 0 1 2.7 2.7L7.4 14.7l-3.6.9.9-3.6 8.8-8.8Z" />
    </svg>
  );
}
function TrashGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M2.8 5h14.4M7.5 5V3.4h5V5M4.6 5l.9 11.1a1.4 1.4 0 0 0 1.4 1.3h6.2a1.4 1.4 0 0 0 1.4-1.3L15.4 5" />
    </svg>
  );
}

function Wallet2() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-[#C9A24D]">
      <path d="M2.8 6.2h12.6a1.8 1.8 0 0 1 1.8 1.8v6.4a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8V6.2Z" />
      <path d="M2.8 6.2 13.2 3.5v2.7" />
      <circle cx="13.8" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
function Rupee() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-[#C9A24D]">
      <path d="M6.5 3.8h7M6.5 7.2h7M11.3 16.2 6.5 11.2h2.1a3.7 3.7 0 0 0 0-7.4" />
    </svg>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}

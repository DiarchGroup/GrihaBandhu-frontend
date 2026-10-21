"use client";

import { ArrowRight, CalendarRange, CloudSun, Flag, HardHat, Loader2, MapPin, NotebookPen, Wallet } from "lucide-react";
import { mapThumbnail } from "@/app/(orgadmin)/orgadmin-projects/_components/detail/data";
import { inr, type PaymentDue, type ProjectModel } from "./data";
import { Card, Panel } from "./shared";
import { formatScheduleDate } from "@/lib/schedule";
import { schedulePace } from "@/lib/project-insights";
import { sitePhotoUrl, type SiteLogEntry } from "@/lib/site-logs";

const PACE = {
  behind: { label: "Behind schedule", className: "bg-[#EF4444]/10 text-[#F87171] ring-[#EF4444]/30" },
  on: { label: "On schedule", className: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/30" },
  ahead: { label: "Ahead of schedule", className: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/30" },
} as const;

const chip = "inline-flex shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ring-1 ring-inset";
const footerLink =
  "mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#C9A24D] no-underline hover:text-[#E5C158] cursor-pointer";

function projectHref(path: string, projectId: string) {
  return `${path}?project=${encodeURIComponent(projectId)}`;
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11.5px] text-white/45">{label}</dt>
      <dd className="mt-1 truncate font-[Canela,serif] text-[15px] font-bold text-white">{value}</dd>
    </div>
  );
}

export default function OverviewTab({
  m,
  projectId,
  canViewPayments,
  paymentDue,
  paymentState,
  logs,
  logsFailed,
  onOpenMilestones,
}: {
  m: ProjectModel;
  projectId: string;
  canViewPayments: boolean;
  paymentDue: PaymentDue | null;
  paymentState: "loading" | "error" | "ready";
  logsFailed: boolean;
  /** undefined while the site logs are still loading. */
  logs: SiteLogEntry[] | undefined;
  onOpenMilestones: () => void;
}) {
  return (
    <div className="space-y-5 sm:space-y-8">
      <ScheduleCard m={m} />
      <div className={`grid grid-cols-1 gap-5 sm:gap-8 ${canViewPayments ? "md:grid-cols-2" : ""}`}>
        <MilestonesCard m={m} onOpen={onOpenMilestones} />
        {canViewPayments && <PaymentsCard m={m} due={paymentDue} state={paymentState} href={projectHref("/payments", projectId)} />}
      </div>
      <SiteUpdateCard projectId={projectId} logs={logs} failed={logsFailed} />
      <DetailsStrip m={m} />
    </div>
  );
}

// Work done against time used: the fill is progress, the tick is today.
function ScheduleCard({ m }: { m: ProjectModel }) {
  const pace = schedulePace(m);
  const progress = pace?.progress ?? (m.progress === null ? null : Math.round(Math.min(100, Math.max(0, m.progress))));
  const overdue = m.daysLeft !== null && m.daysLeft < 0;

  return (
    <Card title="Schedule" subtitle="Work completed against time used" icon={<CalendarRange className="size-4" strokeWidth={1.75} />}>
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="font-[Canela,serif] text-[30px] font-bold leading-none text-[#E5C158] tabular-nums">
            {progress === null ? "-" : `${progress}%`}
            <span className="ml-2 font-sans text-[12.5px] font-medium text-white/50">complete</span>
          </p>
          {pace && <span className={`${chip} ${PACE[overdue && progress !== null && progress < 100 ? "behind" : pace.verdict].className}`}>{overdue && progress !== null && progress < 100 ? "Past end date" : PACE[pace.verdict].label}</span>}
        </div>

        <div
          className="relative mt-5 h-2.5 rounded-full bg-white/[0.08]"
          role="img"
          aria-label={
            pace
              ? `${pace.progress}% of work complete, ${pace.elapsed}% of the schedule elapsed`
              : `${progress ?? 0}% of work complete`
          }
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B8852C] to-[#E5C158]"
            style={{ width: `${progress ?? 0}%` }}
          />
          {pace && (
            <span
              className="absolute -top-1.5 h-[22px] w-0.5 -translate-x-1/2 rounded-full bg-white"
              style={{ left: `${pace.elapsed}%` }}
            />
          )}
        </div>
        <div className="mt-2.5 flex justify-between gap-3 text-[11.5px] text-white/45">
          <span>{formatScheduleDate(m.startDate) ?? "Start not set"}</span>
          {pace && <span className="text-white/70">Today · {pace.elapsed}% of time used</span>}
          <span>{formatScheduleDate(m.endDate) ?? "End not set"}</span>
        </div>

        {!pace && (
          <p className="mt-4 text-[12.5px] leading-relaxed text-white/50">
            A start and end date are needed to compare progress against the plan.
          </p>
        )}

        <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-4">
          <Figure label="Days on site" value={m.daysOnSite === null ? "Not set" : String(m.daysOnSite)} />
          <Figure
            label={overdue ? "Days overdue" : "Days remaining"}
            value={m.daysLeft === null ? "Not set" : String(Math.abs(m.daysLeft))}
          />
          <Figure label="Total duration" value={m.durationDays === null ? "Not set" : `${m.durationDays} days`} />
        </dl>
      </Panel>
    </Card>
  );
}

function MilestonesCard({ m, onOpen }: { m: ProjectModel; onOpen: () => void }) {
  const done = m.milestones.filter(ms => ms.status === "completed").length;
  // What the site is working towards: the active stage, else the first one not started.
  const currentIndex = m.milestones.findIndex(ms => ms.status === "in-progress");
  const index = currentIndex >= 0 ? currentIndex : m.milestones.findIndex(ms => ms.status === "pending");
  const current = index >= 0 ? m.milestones[index] : null;
  const after = index >= 0 ? m.milestones.slice(index + 1).find(ms => ms.status !== "completed") : null;

  return (
    <Card title="Milestones" subtitle="Where the build stands" icon={<Flag className="size-4" strokeWidth={1.75} />}>
      <Panel className="flex h-full flex-col p-4 sm:p-5">
        {m.milestones.length === 0 ? (
          <p className="text-[12.5px] leading-relaxed text-white/50">
            No milestones yet. Once your project manager sets the build stages, the current and next stage show here.
          </p>
        ) : (
          <>
            <p className="text-[12.5px] text-white/50">
              <span className="font-[Canela,serif] text-[22px] font-bold text-white tabular-nums">{done}</span>
              <span className="ml-1.5">of {m.milestones.length} completed</span>
            </p>
            <div className="mt-3 flex gap-1" aria-hidden="true">
              {m.milestones.map((ms, i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${
                    ms.status === "completed" ? "bg-[#22C55E]" : ms.status === "in-progress" ? "bg-[#C9A24D]" : "bg-white/[0.10]"
                  }`}
                />
              ))}
            </div>

            <dl className="mt-5 space-y-3.5">
              {current ? (
                <div>
                  <dt className="text-[11.5px] text-white/45">{current.status === "in-progress" ? "In progress" : "Up next"}</dt>
                  <dd className="mt-1 font-[Canela,serif] text-[15px] font-bold leading-snug text-white">{current.title}</dd>
                  {current.date && <dd className="mt-0.5 text-[12px] text-white/50">Target {current.date}</dd>}
                </div>
              ) : (
                <div>
                  <dt className="text-[11.5px] text-white/45">Status</dt>
                  <dd className="mt-1 font-[Canela,serif] text-[15px] font-bold text-[#22C55E]">All milestones completed</dd>
                </div>
              )}
              {after && (
                <div>
                  <dt className="text-[11.5px] text-white/45">Then</dt>
                  <dd className="mt-1 text-[13px] text-white/75">
                    {after.title}
                    {after.date && <span className="text-white/45"> · {after.date}</span>}
                  </dd>
                </div>
              )}
            </dl>
          </>
        )}
        <button type="button" onClick={onOpen} className={`${footerLink} mt-auto self-start pt-4`}>
          View all milestones <ArrowRight className="size-3.5" />
        </button>
      </Panel>
    </Card>
  );
}

function PaymentsCard({ m, due, state, href }: { m: ProjectModel; due: PaymentDue | null; state: "loading" | "error" | "ready"; href: string }) {
  const paidPercent = m.totalBudget !== null && m.totalBudget > 0 && m.amountPaid !== null ? Math.min(100, Math.max(0, Math.round((m.amountPaid / m.totalBudget) * 100))) : null;

  return (
    <Card title="Payments" subtitle="Paid so far and what is due" icon={<Wallet className="size-4" strokeWidth={1.75} />}>
      <Panel className="flex h-full flex-col p-4 sm:p-5">
        <p className="text-[12.5px] text-white/50">
          <span className="font-[Canela,serif] text-[22px] font-bold text-white tabular-nums">{inr(m.amountPaid)}</span>
          <span className="ml-1.5">of {inr(m.totalBudget)} paid</span>
        </p>
        <div className="mt-3 h-1.5 rounded-full bg-white/[0.10]" role="img" aria-label={`${paidPercent ?? 0}% of the budget paid`}>
          <div className="h-full rounded-full bg-[#C9A24D]" style={{ width: `${paidPercent ?? 0}%` }} />
        </div>

        <dl className="mt-5 space-y-3.5">
          <div>
            <dt className="text-[11.5px] text-white/45">Due now</dt>
            {state !== "ready" ? (
              <dd className="mt-1 text-[13px] text-white/75" role={state === "error" ? "alert" : "status"}>
                {state === "error" ? "Payment schedule unavailable" : "Loading payment schedule…"}
              </dd>
            ) : due ? (
              <>
                <dd className="mt-1 font-[Canela,serif] text-[15px] font-bold leading-snug text-white">
                  {due.label}
                  {due.amount !== null && <span className="text-[#E5C158]"> · {inr(due.amount)}</span>}
                </dd>
                {due.date && <dd className="mt-0.5 text-[12px] text-white/50">{due.date}</dd>}
              </>
            ) : (
              <dd className="mt-1 text-[13px] text-white/75">Nothing due right now</dd>
            )}
          </div>
          {m.budgetRemaining !== null && (
            <div>
              <dt className="text-[11.5px] text-white/45">Balance remaining</dt>
              <dd className="mt-1 text-[13px] text-white/75 tabular-nums">{inr(m.budgetRemaining)}</dd>
            </div>
          )}
        </dl>
        <a href={href} className={`${footerLink} mt-auto self-start pt-4`}>
          Open payments <ArrowRight className="size-3.5" />
        </a>
      </Panel>
    </Card>
  );
}

function formatDay(isoDay: string): string {
  const d = new Date(`${isoDay}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? isoDay
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function SiteUpdateCard({ projectId, logs, failed }: { projectId: string; logs: SiteLogEntry[] | undefined; failed: boolean }) {
  const log = logs?.[0];

  return (
    <Card title="Latest Site Update" subtitle="Most recent log from your site team" icon={<NotebookPen className="size-4" strokeWidth={1.75} />}>
      <Panel className="p-4 sm:p-5">
        {failed ? (
          <p role="alert" className="text-[12.5px] text-white/70">Site updates unavailable. Open Live Monitor to retry.</p>
        ) : logs === undefined ? (
          <div className="grid place-items-center py-6 text-white/40">
            <Loader2 className="size-5 animate-spin" aria-label="Loading site update" />
          </div>
        ) : !log ? (
          <p className="text-[12.5px] leading-relaxed text-white/50">
            No site update posted yet. Daily summaries, worker counts and photos from the site team appear here.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-white/50">
              <time dateTime={log.logDate} className="font-semibold text-[#C9A24D]">{formatDay(log.logDate)}</time>
              {log.labourCount !== null && (
                <span className="inline-flex items-center gap-1"><HardHat className="size-3.5" /> {log.labourCount} workers</span>
              )}
              {log.weather && (
                <span className="inline-flex items-center gap-1"><CloudSun className="size-3.5" /> {log.weather}</span>
              )}
            </div>
            <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-[13.5px] leading-relaxed text-white/85">{log.summary}</p>
            {log.photoKeys.length > 0 && (
              <ul className="mt-4 grid grid-cols-4 gap-2">
                {log.photoKeys.slice(0, 4).map((key, i) => (
                  <li key={key}>
                    <a href={sitePhotoUrl(projectId, key)} target="_blank" rel="noreferrer">
                      <img
                        src={sitePhotoUrl(projectId, key)}
                        alt={`Site photo ${i + 1}, ${formatDay(log.logDate)}`}
                        loading="lazy"
                        className="aspect-square w-full rounded-lg border border-white/[0.08] object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <a href={projectHref("/live-monitor", projectId)} className={footerLink}>
          All site updates <ArrowRight className="size-3.5" />
        </a>
      </Panel>
    </Card>
  );
}

// Reference details that don't change day to day; name, client and status
// already sit in the hero above.
function DetailsStrip({ m }: { m: ProjectModel }) {
  if (!m.location && !m.alert && !m.lastUpdated) return null;

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#121214] p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          {m.location && (
            <p className="flex items-start gap-2 text-[13px] text-white/80">
              <MapPin className="mt-0.5 size-4 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
              <span className="min-w-0">{m.location}</span>
            </p>
          )}
          {m.alert && <p className="text-[12.5px] leading-relaxed text-white/55">{m.alert}</p>}
          {m.lastUpdated && <p className="text-[11.5px] text-white/40">Last updated {m.lastUpdated}</p>}
        </div>
        {m.location && (
          <img
            src={mapThumbnail(m.location)}
            alt=""
            aria-hidden
            className="hidden h-14 w-24 shrink-0 rounded-lg border border-white/[0.08] object-cover sm:block"
          />
        )}
      </div>
    </div>
  );
}

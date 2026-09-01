"use client";

import { useMemo, useState } from "react";
import { Building2, Search, AlertCircle } from "lucide-react";
import type { PlatformOrganization } from "@/lib/server/organizations";

// Shared placement; per-image sizes below, since the ratios differ widely.
// `object-bottom` sits them all on the same baseline so nothing floats.
const METRIC_ART =
  "pointer-events-none select-none hidden sm:block object-contain object-bottom absolute bottom-0 right-3 " +
  "opacity-95 transition-transform group-hover:scale-105";

// key -> size class, keyed to each image's ratio. The two carrying extra empty
// space below the subject are nudged down to share the others' baseline.
const METRIC_ART_SIZE = {
  orgs: "h-20 w-[92px] translate-y-2",
  projects: "h-24 w-[110px] translate-y-2",
  inProgress: "h-[72px] w-[76px]",
  avg: "h-[76px] w-[66px]",
} as const;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

// Rendered from the server-fetched list; there is no client fetch here, so the
// org list never reaches a non-platform-admin's browser.
export default function OrganizationsTable({
  adminName,
  organizations,
  failure,
}: {
  adminName: string;
  organizations: PlatformOrganization[];
  failure: "forbidden" | "unavailable" | null;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter(
      (o) => o.name.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)
    );
  }, [organizations, query]);

  // Counts are undefined when an org's project call failed; summing only the
  // known ones keeps a partial failure from understating the platform total.
  const { totalProjects, totalInProgress } = useMemo(() => {
    return organizations.reduce(
      (acc, o) => ({
        totalProjects: acc.totalProjects + (o.projectCount ?? 0),
        totalInProgress: acc.totalInProgress + (o.inProgressCount ?? 0),
      }),
      { totalProjects: 0, totalInProgress: 0 }
    );
  }, [organizations]);

  const avgPerOrg =
    organizations.length > 0 ? Math.round(totalProjects / organizations.length) : 0;

  const metric = (value: number) => (failure ? "—" : String(value));

  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tight !text-white">
        Platform Overview
      </h1>

      <div className="rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-6 sm:p-8 flex flex-col gap-6 shadow-[0_0_40px_rgba(201,146,59,0.22)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-[#C9A24D]/15 blur-3xl pointer-events-none rounded-full" />

        <div className="relative z-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-white font-serif font-bold">{getGreeting()}, </span>
            <span className="text-[#E5C158] font-serif font-bold">{adminName}</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 font-medium">
            Platform Admin — here&apos;s what&apos;s happening across every organization
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Organizations</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {metric(organizations.length)}
              </span>
              <img
                src="/admin/dash-organization.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.orgs}`}
              />
            </div>
          </div>

          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Total Projects</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {metric(totalProjects)}
              </span>
              <img
                src="/admin/dash-projects-created.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.projects}`}
              />
            </div>
          </div>

          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">In Progress</span>
            <div className="flex items-end justify-between relative z-10">
              <span className="text-3xl font-extrabold text-[#E5C158]">
                {metric(totalInProgress)}
              </span>
              <img
                src="/admin/dash-in-progress.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.inProgress}`}
              />
            </div>
          </div>

          <div className="bg-[#18181A] rounded-2xl p-4.5 border border-zinc-800/80 flex flex-col justify-between h-[104px] relative overflow-hidden group">
            <span className="text-xs font-medium text-zinc-400">Avg per Org</span>
            <div className="flex items-end justify-between relative z-10">
              <div className="min-w-0">
                <span className="block text-3xl font-extrabold leading-none text-[#E5C158]">
                  {metric(avgPerOrg)}
                </span>
                <span className="block text-[11px] font-medium text-zinc-500">
                  Projects per org
                </span>
              </div>
              <img
                src="/admin/dash-team-members.webp"
                alt=""
                aria-hidden
                className={`${METRIC_ART} ${METRIC_ART_SIZE.avg}`}
              />
            </div>
          </div>
        </div>
      </div>

      <section className="flex flex-col rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-5 sm:p-7 shadow-[0_0_40px_rgba(201,146,59,0.22)] gap-6 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#C9923B]/22 via-[#C9923B]/6 to-transparent pointer-events-none rounded-t-3xl" />

        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
          <h2 className="text-xl sm:text-2xl font-serif font-bold !text-white">
            All Organizations
          </h2>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-[360px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search organizations by name or id…"
                className="h-11 w-full rounded-full border border-[#2B2B2E] bg-[#161618] pl-11 pr-4 text-[13px] text-white placeholder:text-zinc-500 outline-none transition-all focus:border-[#D4A345]"
              />
            </div>

            {/* Same reset control as the project tables, so it reads identically. */}
            <button
              type="button"
              onClick={() => setQuery("")}
              title="Clear search"
              aria-label="Clear search"
              className="size-10 p-0 rounded-full bg-[#161618] hover:bg-[#252528] border border-[#3E1F1F] grid place-items-center cursor-pointer transition-colors shrink-0"
            >
              <svg className="size-4 fill-[#FF3B30] text-[#FF3B30]" viewBox="0 0 24 24">
                <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
              </svg>
            </button>
          </div>
        </header>

        {failure ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center relative z-10">
            <AlertCircle className="size-5 text-[#F04438]" />
            <p className="text-[14px] font-semibold text-white">
              {failure === "forbidden"
                ? "Platform admin access required"
                : "Couldn’t load organizations"}
            </p>
            <p className="text-[13px] text-zinc-400">
              {failure === "forbidden"
                ? "This account can’t read the platform organization list."
                : "The organization service is unreachable. This is usually temporary."}
            </p>
          </div>
        ) : (
          <div className="no-scrollbar overflow-x-auto relative z-10">
            <table className="w-full min-w-[820px] text-left border-separate border-spacing-y-2">
              <thead>
                <tr className="bg-[#202023] text-[#C9A24D] text-xs sm:text-sm font-semibold">
                  <th className="py-4 pl-6 rounded-l-2xl font-semibold">Organization</th>
                  <th className="py-4 px-4 font-semibold">Organization ID</th>
                  <th className="py-4 px-4 text-center font-semibold">Projects</th>
                  <th className="py-4 px-4 text-center font-semibold">In Progress</th>
                  <th className="py-4 px-4 rounded-r-2xl font-semibold">Created</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-14 text-center text-sm text-zinc-400">
                      {query ? "No organizations match your search." : "No organizations found."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((o) => (
                    <tr
                      key={o.id}
                      className="text-xs sm:text-sm odd:bg-[#121214] even:bg-[#171719] transition-colors"
                    >
                      <td className="px-3 py-4 pl-6 align-middle">
                        <span className="inline-flex items-center gap-2 font-bold text-white">
                          <Building2 className="size-4 shrink-0 text-[#C9A24D]" strokeWidth={1.75} />
                          {o.name}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <span className="font-mono text-[11px] text-white/50 break-all">{o.id}</span>
                      </td>
                      <td className="px-4 py-4 align-middle text-center">
                        <Count value={o.projectCount} />
                      </td>
                      <td className="px-4 py-4 align-middle text-center">
                        <Count value={o.inProgressCount} muted />
                      </td>
                      <td className="px-4 py-4 align-middle text-zinc-300">
                        {formatDate(o.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// Undefined means that org's project call failed — a dash, not a misleading 0.
function Count({ value, muted = false }: { value?: number; muted?: boolean }) {
  if (value === undefined) return <span className="text-zinc-500">—</span>;
  return (
    <span className={`font-extrabold tabular-nums ${muted ? "text-[#FACC15]" : "text-white"}`}>
      {value}
    </span>
  );
}

// Backend dates are ISO strings; anything unparseable renders as a dash.
function formatDate(value?: string) {
  if (!value) return <span className="text-zinc-500">—</span>;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return <span className="text-zinc-500">—</span>;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

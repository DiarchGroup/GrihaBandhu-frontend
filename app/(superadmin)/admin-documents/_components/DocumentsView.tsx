"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText, FileCheck2, Clock, AlertCircle, Search, SlidersHorizontal,
  ChevronRight, Loader2, Building2, X,
} from "lucide-react";
import { fetchProjects } from "@/lib/projects";
import { useDocumentOverrides } from "@/lib/document-files-store";
import {
  toDocumentProject, rollup, approvedPercent, type DocumentProject,
} from "./documents-data";

export default function DocumentsView({ myOrgId, orgName }: { myOrgId: string | null; orgName: string }) {
  const router = useRouter();
  const [projects, setProjects] = useState<DocumentProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const overrides = useDocumentOverrides();

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      const list = await fetchProjects();
      if (!active) return;
      setProjects(list.map((p, i) => toDocumentProject(p, i)));
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  // Apply any local document edits on top of the generated sets.
  const withOverrides = useMemo(
    () => projects.map((p) => (overrides[p.id] ? { ...p, files: overrides[p.id] } : p)),
    [projects, overrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return withOverrides;
    return withOverrides.filter((p) =>
      [p.name, p.code, p.location].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [withOverrides, query]);

  // Platform-wide totals across every (filtered) project.
  const totals = useMemo(
    () => rollup(filtered.flatMap((p) => p.files)),
    [filtered],
  );

  const open = (id: string) => router.push(`/admin-documents/${encodeURIComponent(id)}`);

  return (
    <div className="flex flex-1 flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-lg border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div>
          <h1 className="text-[28px] lg:text-[34px] font-extrabold tracking-tight text-[#111111] leading-none">
            Documents
          </h1>
          <p className="text-sm text-[#6B7280] leading-relaxed mt-1.5">
            All project documents across your organization.
          </p>
        </div>
        <span className="inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-[#F3F4F6] px-3 text-[12px] font-semibold text-[#6B7280] sm:self-auto">
          <Building2 className="size-3.5 text-[#9CA3AF]" strokeWidth={1.75} />
          {orgName || "—"}
        </span>
      </div>

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<FileText className="size-5" />} tone="blue" label="Total Documents" value={String(totals.total)} sub="Across all projects" />
        <StatCard icon={<FileCheck2 className="size-5" />} tone="green" label="Approved" value={String(totals.approved)} sub="Signed off" />
        <StatCard icon={<Clock className="size-5" />} tone="amber" label="Pending" value={String(totals.pending)} sub="Awaiting review" />
        <StatCard icon={<AlertCircle className="size-5" />} tone="red" label="Rejected" value={String(totals.rejected)} sub="Needs attention" />
      </div>

      {/* Search */}
      <div className="flex items-center gap-2.5 rounded-lg border border-[#E8EAED] bg-white p-2.5 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-[18px] text-[#4B5563] transition-colors group-focus-within:text-[#2E6BD6]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search project..."
            className="h-10 w-full rounded-md bg-transparent pl-11 pr-10 text-[13px] font-medium text-[#111111] placeholder:text-[#6B7280] outline-none transition-all focus:bg-[#FAFBFC]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-full text-[#4B5563] hover:bg-[#F0F1F3] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#E8EAED] px-3.5 text-[13px] font-semibold text-[#6B7280] hover:bg-[#FAFBFC] cursor-pointer transition-colors"
        >
          <SlidersHorizontal className="size-4" strokeWidth={1.75} /> Filters
        </button>
      </div>

      {/* Projects table */}
      <section className="flex flex-col rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead className="bg-white shadow-[inset_0_-1px_0_#EDEEF1]">
              <tr className="text-[12px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
                <th className="px-5 py-3.5">Project</th>
                <th className="px-3 py-3.5">Documents</th>
                <th className="px-3 py-3.5">Approved</th>
                <th className="px-3 py-3.5">Pending</th>
                <th className="px-3 py-3.5">Rejected</th>
                <th className="px-3 py-3.5 w-[180px]">Approval Rate</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2F4]">
              {loading ? (
                <tr><td colSpan={7} className="py-14 text-center text-sm text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading documents…</span>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-14 text-center text-sm text-[#9CA3AF]">
                  {query ? "No projects match your search." : "No projects found."}
                </td></tr>
              ) : (
                filtered.map((p) => <ProjectRow key={p.id} p={p} onOpen={() => open(p.id)} />)
              )}
            </tbody>
          </table>
        </div>
        {!loading && filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-[#F0F1F3]">
            <p className="text-[12px] text-[#6B7280]">
              Showing 1 to {filtered.length} of {filtered.length} project{filtered.length === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------- Projects table row ---------- */

function ProjectRow({ p, onOpen }: { p: DocumentProject; onOpen: () => void }) {
  const r = rollup(p.files);
  const pct = approvedPercent(p);
  return (
    <tr onClick={onOpen} className="text-[13px] cursor-pointer transition-colors hover:bg-[#F5F8FE]">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-md bg-[#EEF3FA] text-[#2B5D97]">
            <Building2 className="size-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-[#111111] truncate">{p.name}</p>
            <p className="text-[11px] font-medium text-[#9CA3AF]">{p.code}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-4 font-semibold text-[#111111]">{r.total}</td>
      <td className="px-3 py-4 font-semibold text-[#059669]">{r.approved}</td>
      <td className={`px-3 py-4 font-semibold ${r.pending ? "text-[#B45309]" : "text-[#9CA3AF]"}`}>{r.pending}</td>
      <td className={`px-3 py-4 font-semibold ${r.rejected ? "text-[#DC2626]" : "text-[#9CA3AF]"}`}>{r.rejected}</td>
      <td className="px-3 py-4">
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-[#EEF0F3]">
            <div className="h-full rounded-full bg-[#059669] transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="w-9 text-right text-[12px] font-semibold text-[#6B7280] tabular-nums">{pct}%</span>
        </div>
      </td>
      <td className="px-5 py-4 text-right">
        <span className="inline-grid size-7 place-items-center rounded-md text-[#9CA3AF] hover:bg-[#F0F1F3] hover:text-[#374151] transition-colors">
          <ChevronRight className="size-4" />
        </span>
      </td>
    </tr>
  );
}

/* ---------- Stat card ---------- */

const TONES = {
  blue: "bg-[#EEF3FA] text-[#2B5D97]",
  amber: "bg-[#FEF6E7] text-[#B45309]",
  green: "bg-[#ECFDF5] text-[#059669]",
  red: "bg-[#FEF2F2] text-[#DC2626]",
} as const;

function StatCard({
  icon, tone, label, value, sub,
}: {
  icon: React.ReactNode; tone: keyof typeof TONES; label: string; value: string; sub: string;
}) {
  return (
    <div className="flex items-start gap-3.5 rounded-xl border border-[#E8EAED] bg-white p-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <div className={`grid size-11 shrink-0 place-items-center rounded-lg ${TONES[tone]}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">{label}</p>
        <p className="mt-1 text-[20px] font-extrabold tracking-tight text-[#111111] tabular-nums truncate">{value}</p>
        <p className="mt-0.5 text-[12px] text-[#6B7280]">{sub}</p>
      </div>
    </div>
  );
}

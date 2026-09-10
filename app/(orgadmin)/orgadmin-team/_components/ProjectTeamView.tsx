"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, ChevronRight, Building2, MapPin, UserPlus, Search, Trash2,
  Eye, Pencil, Home, CalendarDays, CircleDollarSign,
} from "lucide-react";
import {
  addProjectMemberByEmail, deleteProject, invalidateUserCache, type Project,
} from "@/lib/projects";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  StatusBadge, HeroStat, HeroProgressCard, GoldButton,
} from "../../orgadmin-projects/_components/detail/shared";
import type { ProjectTeamMember } from "./team-data";
import AddUserModal from "./AddUserModal";

function inr(n?: number): string {
  if (n === undefined) return "—";
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function ProjectTeamView({
  project, members, onMembersChanged,
}: {
  project: Project;
  members: ProjectTeamMember[];
  // Refetches the members list after a mutation.
  onMembersChanged?: () => Promise<void> | void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [m.role, m.manager, m.email, m.phone].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [members, query]);

  async function doDelete() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteProject(project.id);
      setDeleting(false);
      setConfirmDelete(false);
      router.push("/orgadmin-team");
    } catch (err) {
      setDeleting(false);
      setError(err instanceof Error ? err.message : "Couldn't delete this project. Please try again.");
    }
  }

  return (
    <section className="flex flex-1 flex-col gap-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => router.push("/orgadmin-team")}
          className="inline-flex items-center gap-1.5 font-medium text-[#C9A24D] transition-colors hover:text-[#E5C158] cursor-pointer"
        >
          <ChevronLeft className="size-3.5" /> Teams
        </button>
        <ChevronRight className="size-3.5 text-white/30" />
        <span className="truncate font-medium text-white/70">{project.name}</span>
      </nav>

      {/* Hero — mirrors the project detail header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate font-[Canela,serif] text-[24px] font-bold leading-none tracking-tight text-white! lg:text-[28px]">
              {project.name}
            </h1>
            <StatusBadge status={project.status ?? "Active"} />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-white/60">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} /> Grihabandhu
            </span>
            {project.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} /> {project.location}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={project.progressPercent ?? 0} note="On Schedule" />
          <HeroStat label="Days on site" value={String(project.daysOnSite ?? 0)} icon={<Home className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Days left" value={String(project.daysRemaining ?? 0)} icon={<CalendarDays className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Amount paid" value={inr(project.amountPaidInr)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Total budget" value={inr(project.totalBudgetInr)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
        </div>
      </div>

      {/* People & Roles */}
      <section className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <header className="flex flex-col gap-3 px-2 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white! shrink-0">People &amp; Roles</h2>
          <div className="flex flex-wrap items-center gap-2.5 sm:ml-auto">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-white/35" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, role or email"
                className="h-10 w-full sm:w-[260px] rounded-full border border-white/[0.09] bg-[#161514] pl-10 pr-4 text-[12.5px] text-white outline-none transition-colors placeholder:text-white/40 focus:border-[#C9A24D]/50"
              />
            </div>
            <GoldButton onClick={() => setInviteOpen(true)}>
              <UserPlus className="size-3.5" strokeWidth={2} /> Invite Team Member
            </GoldButton>
          </div>
        </header>

        {/* Height follows the data, capped so long teams scroll internally. */}
        <div className="no-scrollbar max-h-[480px] overflow-auto">
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Role name</Th>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone number</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[13px] text-white/45">
                    {query ? "No people match your search." : "No team members yet."}
                  </td>
                </tr>
              ) : (
                filtered.map((m, i) => {
                  // Zebra stripe on cells: border-separate won't paint a <tr> background.
                  const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
                  return (
                    <tr key={m.id} className="group text-[12.5px]">
                      <Td className={`${cell} pl-5 font-medium text-white`}>{m.role}</Td>
                      <Td className={`${cell} text-white/85`}>{m.manager}</Td>
                      <Td className={`${cell} text-white/70`}>{m.email}</Td>
                      <Td className={`${cell} whitespace-nowrap text-white/85`}>{m.phone}</Td>
                      <Td className={`${cell} pr-5`}>
                        <span className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/orgadmin-team/${encodeURIComponent(project.id)}/${encodeURIComponent(m.id)}`,
                              )
                            }
                            aria-label={`View ${m.manager}`}
                            title="View member"
                            className="p-1 text-[#C77DFF] transition-colors hover:text-[#E0AAFF] cursor-pointer"
                          >
                            <Eye className="size-4" strokeWidth={2.25} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${m.manager}`}
                            title="Edit"
                            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${m.manager}`}
                            title="Remove"
                            className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </span>
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Delete project — bottom-right, as in the design */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => { setError(null); setConfirmDelete(true); }}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#F04438]/40 bg-[#F04438]/10 px-4 text-[12.5px] font-bold text-[#F04438] transition-colors hover:bg-[#F04438]/20 cursor-pointer"
        >
          <Trash2 className="size-4" /> Delete project
        </button>
      </div>

      <AddUserModal
        open={inviteOpen}
        projects={[{ id: project.id, name: project.name }]}
        onClose={() => setInviteOpen(false)}
        onSubmit={async (u) => {
          // Throwing keeps the modal open and surfaces the message inline.
          await addProjectMemberByEmail(project.id, { email: u.email, roleId: u.roleId });
          // The invitee may be new to the directory — refetch it, or their row
          // would show the raw userId until the cache expires.
          invalidateUserCache();
          await onMembersChanged?.();
        }}
      />

      {confirmDelete && (
        <ConfirmDeleteModal
          eyebrow="Delete project"
          body={
            <>
              <span className="font-medium text-white/85">{project.name}</span> and everything
              linked to it will be permanently deleted. This action cannot be undone.
            </>
          }
          details={[
            "All payments and receipts",
            "Estimates and BOQ lines",
            "Milestones and schedule",
            "Design documents and floor plans",
            "Site logs and photos",
            "Team members and role assignments",
          ]}
          error={error}
          busy={deleting}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={doDelete}
        />
      )}
    </section>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}

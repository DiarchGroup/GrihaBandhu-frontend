"use client";

import { useQuery } from "@tanstack/react-query";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { EmptyState, SectionHeading } from "./shared";

// GET /projects/:projectId/members → [{ userId, role: { id, name }, assignedAt }].
// The route enriches each row from GET /users, so name/email are present
// whenever the caller may list the directory — null otherwise.
type Member = {
  userId: string;
  name: string | null;
  email: string | null;
  roleName: string | null;
  roleId: string | null;
  assignedAt: string | null;
};

function normalizeMembers(raw: unknown): Member[] {
  const root: any = (raw as any)?.data ?? raw ?? {};
  const list: any[] = Array.isArray(root)
    ? root
    : root.members ?? root.items ?? root.users ?? [];

  return list.map((m: any, i: number) => ({
    userId: String(m?.userId ?? m?.user_id ?? m?.id ?? `member-${i}`),
    name: str(m?.name ?? m?.user?.name ?? m?.fullName ?? m?.full_name),
    email: str(m?.email ?? m?.user?.email),
    // `role` is an object here; fall back to a plain string for other shapes.
    roleName: str(m?.role?.name ?? m?.role ?? m?.roleName ?? m?.role_name),
    roleId: str(m?.role?.id ?? m?.roleId ?? m?.role_id),
    assignedAt: formatTimestamp(m?.assignedAt ?? m?.assigned_at),
  }));
}

function str(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

// "2026-08-03T13:58:16.607Z" → "3 Aug 2026, 7:28 pm" (local).
function formatTimestamp(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MembersTab({ projectId }: { projectId: string }) {
  const { can } = useProjectAccess();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "members"),
    enabled: can(PERMISSIONS.projectView),
    retry: false,
  });

  // A 403 hides the section entirely — gating, not an error.
  if (isForbidden(data)) return null;

  const members = data ? normalizeMembers(data) : [];

  return (
    <section className="rounded-[18px] border border-[var(--lux-line)] bg-white overflow-hidden">
      <SectionHeading title="Members" />

      {isLoading ? (
        <EmptyState message="Loading members…" />
      ) : isError ? (
        <EmptyState message="Unable to load members." />
      ) : members.length === 0 ? (
        <EmptyState message="No members on this project yet." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--lux-moss)] opacity-60 border-b border-[var(--lux-line)]">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-3 py-4">Email</th>
                <th className="px-6 py-4">Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lux-line)]">
              {members.map((member) => (
                <tr key={member.userId} className="text-[13px] hover:bg-[var(--lux-paper)] transition-colors">
                  {/* Without a name the id is the only identity there is, so it
                      stands in — monospaced, since it reads as an id not a name. */}
                  <td className={`px-6 py-3.5 font-medium text-[var(--lux-deep)] ${member.name ? "" : "font-mono text-[11.5px] opacity-80"}`}>
                    {member.name ?? member.userId}
                  </td>
                  <td className="px-6 py-3.5 text-[var(--lux-deep)]">{member.roleName}</td>
                  <td className="px-3 py-3.5 text-[var(--lux-moss)] opacity-80">{member.email ?? "—"}</td>
                  <td className="px-6 py-3.5 text-[var(--lux-moss)] opacity-80">{member.assignedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

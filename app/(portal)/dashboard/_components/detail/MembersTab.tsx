"use client";

import { useQuery } from "@tanstack/react-query";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { EmptyState } from "./shared";
import { ShieldCheck, User } from "lucide-react";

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
    <div className="w-full">
      {isLoading ? (
        <EmptyState 
          icon={<User className="size-6" />}
          message="Loading members…" 
        />
      ) : isError ? (
        <EmptyState 
          icon={<User className="size-6" />}
          message="Unable to load members." 
        />
      ) : members.length === 0 ? (
        <EmptyState 
          icon={<User className="size-6" />}
          message="No members have been assigned to this project yet." 
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {members.map((member) => (
            <div key={member.userId} className="bg-white rounded-[32px] p-8 border border-[#ECE6DD] shadow-sm hover:shadow-[0_12px_40px_rgba(43,10,69,0.06)] transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-6">
                  <div className="size-16 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] flex items-center justify-center text-[#2B0A45] font-header text-[20px] shadow-sm group-hover:bg-[#2B0A45] group-hover:text-[#D4A34A] transition-colors">
                    ID
                  </div>
                  {member.roleName && (
                    <span className="bg-purple-50 text-purple-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-purple-100">
                      {member.roleName}
                    </span>
                  )}
                </div>

                <div className="mb-8">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#8F8A94] mb-2">Member ID</p>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-emerald-500" />
                    <p className="text-[13px] font-mono text-[#0D0B0E] bg-[#FCFAF6] p-2.5 rounded-[12px] border border-[#ECE6DD] truncate w-full group-hover:border-[#2B0A45]/30 transition-colors">
                      {member.userId}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#ECE6DD] flex items-center justify-between text-[12px] font-medium text-[#8F8A94]">
                <span className="uppercase tracking-widest text-[10px] font-bold">Assigned</span>
                <span className="text-[#0D0B0E] font-medium">{member.assignedAt}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

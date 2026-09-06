"use client";

import { useQuery } from "@tanstack/react-query";
import { PERMISSIONS } from "@/lib/permissions";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { EmptyState } from "./shared";
import { ShieldCheck, User, Calendar } from "lucide-react";
import { formatTimestamp } from "@/lib/format-timestamp";

// GET /projects/:projectId/members → [{ userId, role: { id, name }, assignedAt }].
// The route enriches each row from GET /users, so name/email are present
// whenever the caller may list the directory — null otherwise.
type Member = {
  userId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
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
    phone: str(
      m?.phone ??
      m?.phoneNumber ??
      m?.phone_number ??
      m?.user?.phone ??
      m?.user?.phoneNumber ??
      m?.user?.phone_number ??
      m?.mobile ??
      m?.user?.mobile
    ),
    // `role` is an object here; fall back to a plain string for other shapes.
    roleName: str(m?.role?.name ?? m?.role ?? m?.roleName ?? m?.role_name),
    roleId: str(m?.role?.id ?? m?.roleId ?? m?.role_id),
    assignedAt: formatTimestamp(m?.assignedAt ?? m?.assigned_at),
  }));
}

// The homeowner is the project's owner, so their card leads. Matches on the
// stable role id, falling back to the label for other payload shapes.
function isClientHomeowner(m: Member): boolean {
  return (
    m.roleId === "role_client_homeowner" ||
    /client|homeowner/i.test(m.roleName ?? "")
  );
}

// Stable: only the homeowner is lifted, everything else keeps API order.
function sortMembers(members: Member[]): Member[] {
  return [
    ...members.filter(isClientHomeowner),
    ...members.filter((m) => !isClientHomeowner(m)),
  ];
}

function str(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

function getInitials(name: string) {
  if (!name || name === "Unknown Member") return "??";
  return name.trim().split(/\s+/).map(n => n[0]).filter(Boolean).join("").toUpperCase().slice(0, 2);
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

  const members = data ? sortMembers(normalizeMembers(data)) : [];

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
          {members.map((member) => {
            const displayName = member.name || "Unknown Member";
            const initials = getInitials(displayName);

            return (
              <div key={member.userId} className="overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] p-4 sm:p-4.5 shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="size-11 rounded-full bg-white/[0.06] border border-[#C9A24D]/40 text-[#C9A24D] text-[14px] font-bold grid place-items-center shrink-0">
                      {initials}
                    </div>
                    {member.roleName && (
                      <div className="bg-[#C9A24D]/10 text-[#C9A24D] text-[10.5px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0 ring-1 ring-inset ring-[#C9A24D]/30">
                        {member.roleName}
                      </div>
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <h3 className="font-[Canela,serif] text-[16px] font-bold text-white! mb-1">
                      {displayName}
                    </h3>
                    {/* Absent when the caller can't list the directory. */}
                    {member.email && (
                      <p className="text-[12.5px] text-white/55 break-all" title={member.email}>
                        <span className="font-medium text-white/80">Email:</span> {member.email}
                      </p>
                    )}
                    {member.phone && (
                      <p className="text-[12.5px] text-white/55 break-all" title={member.phone}>
                        <span className="font-medium text-white/80">Phone:</span> {member.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-[12px] text-white/50">
                  <span className="font-medium">Assigned</span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="size-3.5" />
                    {member.assignedAt || "Unknown Date"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

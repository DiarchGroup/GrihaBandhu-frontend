"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProject, fetchProjectMembersWithUsers } from "@/lib/projects";
import { toProjectTeamMember, type ProjectTeamMember } from "./team-data";
import MemberDetailView from "./MemberDetailView";

export default function MemberDetailLoader({
  projectId, memberId,
}: {
  projectId: string; memberId: string;
}) {
  const router = useRouter();
  const [member, setMember] = useState<ProjectTeamMember | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const project = await fetchProject(projectId);
      if (!active) return;
      if (!project) { setLoading(false); return; }

      try {
        const rows = await fetchProjectMembersWithUsers(projectId);
        // memberId is the row id toProjectTeamMember() builds: `${projectId}-${userId}`.
        const found = rows
          .map((r) => toProjectTeamMember(project, r))
          .find((m) => m.id === memberId) ?? null;
        if (active) setMember(found);
      } catch {
        if (active) setMember(null);
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [projectId, memberId]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-white/45">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading member…
        </span>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-[15px] font-semibold text-white">Member not found</p>
        <p className="text-[13px] text-white/55">This person may have been removed from the project.</p>
        <button
          type="button"
          onClick={() => router.push(`/orgadmin-team/${encodeURIComponent(projectId)}`)}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to the project team
        </button>
      </div>
    );
  }

  return (
    <MemberDetailView
      member={member}
      backHref={`/orgadmin-team/${encodeURIComponent(projectId)}`}
    />
  );
}

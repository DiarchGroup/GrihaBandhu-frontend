"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProjects, type Project } from "@/lib/projects";
import { toTeamMembers, type TeamMember } from "./team-data";
import MemberDetailView from "./MemberDetailView";

export default function MemberDetailLoader({
  projectId, memberId,
}: {
  projectId: string; memberId: string;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      const list = await fetchProjects();
      if (active) setProjects(list);
    })();
    return () => { active = false; };
  }, []);

  const member: TeamMember | null = useMemo(() => {
    if (!projects) return null;
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) return null;
    return toTeamMembers(projects[idx], idx).find((m) => m.id === memberId) ?? null;
  }, [projects, projectId, memberId]);

  if (projects === null) {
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
          onClick={() => router.push(`/admin-team/${encodeURIComponent(projectId)}`)}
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
      backHref={`/admin-team/${encodeURIComponent(projectId)}`}
    />
  );
}

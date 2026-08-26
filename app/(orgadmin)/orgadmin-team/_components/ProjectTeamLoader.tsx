"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProject, fetchProjectMembersWithUsers, type Project } from "@/lib/projects";
import { sortProjectTeam, toProjectTeamMember, type ProjectTeamMember } from "./team-data";
import ProjectTeamView from "./ProjectTeamView";

export default function ProjectTeamLoader({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [resolved, setResolved] = useState<
    { project: Project; members: ProjectTeamMember[] } | null
  >(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const project = await fetchProject(projectId);
    if (!project) { setLoading(false); return; }

    // A members read the caller can't make leaves the team empty rather than
    // showing the project as missing.
    let members: ProjectTeamMember[] = [];
    try {
      const rows = await fetchProjectMembersWithUsers(projectId);
      members = sortProjectTeam(rows.map((r) => toProjectTeamMember(project, r)));
    } catch {
      members = [];
    }
    setResolved({ project, members });
    setLoading(false);
  }, [projectId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-white/45">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading team…
        </span>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-[15px] font-semibold text-white">Project not found</p>
        <p className="text-[13px] text-white/55">This project may have been removed or you don&apos;t have access.</p>
        <button
          type="button"
          onClick={() => router.push("/orgadmin-team")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Teams
        </button>
      </div>
    );
  }

  return (
    <ProjectTeamView
      project={resolved.project}
      members={resolved.members}
      onMembersChanged={load}
    />
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProjects, type Project } from "@/lib/projects";
import { toTeamMembers, type TeamMember } from "./team-data";
import ProjectTeamView from "./ProjectTeamView";

export default function ProjectTeamLoader({ projectId }: { projectId: string }) {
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

  const resolved = useMemo((): { project: Project; members: TeamMember[] } | null => {
    if (!projects) return null;
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) return null;
    return { project: projects[idx], members: toTeamMembers(projects[idx], idx) };
  }, [projects, projectId]);

  if (projects === null) {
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
          onClick={() => router.push("/admin-team")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Teams
        </button>
      </div>
    );
  }

  return <ProjectTeamView project={resolved.project} members={resolved.members} />;
}

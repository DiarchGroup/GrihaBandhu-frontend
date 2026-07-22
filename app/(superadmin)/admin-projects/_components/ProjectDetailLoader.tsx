"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProject, type Project } from "@/lib/projects";
import ProjectDetailView from "./ProjectDetailView";

export default function ProjectDetailLoader({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchProject(projectId).then((p) => {
      if (active) { setProject(p); setLoading(false); }
    });
    return () => { active = false; };
  }, [projectId]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-[#9CA3AF]">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading project…
        </span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-[15px] font-semibold text-[#111111]">Project not found</p>
        <p className="text-[13px] text-[#6B7280]">This project may have been removed or you don&apos;t have access.</p>
        <button
          type="button"
          onClick={() => router.push("/admin-projects")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2E6BD6] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Projects
        </button>
      </div>
    );
  }

  return <ProjectDetailView project={project} />;
}

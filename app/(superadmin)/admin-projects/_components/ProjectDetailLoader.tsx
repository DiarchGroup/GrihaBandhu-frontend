"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchOrganizations, fetchProject, type Project } from "@/lib/projects";
import ProjectDetailView from "./ProjectDetailView";

export default function ProjectDetailLoader({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  // Organizations are fetched alongside: orgLabel() resolves an org id to its
  // real name from a map that only fetching them populates. Without this the
  // detail page can only show "Org 01KY9P14". Both are cached, and a failure
  // here just leaves that fallback in place.
  const load = useCallback(async () => {
    const [p] = await Promise.all([fetchProject(projectId), fetchOrganizations()]);
    setProject(p);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-white/45">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading project…
        </span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-[15px] font-semibold text-white">Project not found</p>
        <p className="text-[13px] text-white/55">This project may have been removed or you don&apos;t have access.</p>
        <button
          type="button"
          onClick={() => router.push("/admin-projects")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Projects
        </button>
      </div>
    );
  }

  return <ProjectDetailView project={project} onSaved={load} />;
}

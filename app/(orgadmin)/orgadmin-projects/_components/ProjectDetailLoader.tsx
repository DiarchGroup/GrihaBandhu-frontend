"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProject, type Project } from "@/lib/projects";
import ProjectDetailView from "./ProjectDetailView";

export default function ProjectDetailLoader({
  projectId,
  backHref = "/orgadmin-projects",
}: {
  projectId: string;
  // The project-manager and site-supervisor sections reuse this loader under
  // /pm-projects and /sitesv-sites.
  backHref?: string;
}) {
  const router = useRouter();
  // ?tab= deep-links a specific tab; the row actions in the supervisor tables
  // use it to land on Camera, Floor Plans or Updates directly.
  const initialTab = useSearchParams().get("tab") ?? undefined;
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  // No GET /organizations here: it is platform-admin-only, and this loader only
  // ever renders for an org admin or a PM — both 403. orgLabel() falls back to a
  // derived label for the one field that used it.
  const load = useCallback(async () => {
    const p = await fetchProject(projectId);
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
          onClick={() => router.push(backHref)}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Projects
        </button>
      </div>
    );
  }

  return (
    <ProjectDetailView
      project={project}
      onSaved={load}
      backHref={backHref}
      initialTab={initialTab}
    />
  );
}

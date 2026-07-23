"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProjects, type Project } from "@/lib/projects";
import { useDocumentOverrides } from "@/lib/document-files-store";
import { toDocumentProject, type DocumentProject } from "./documents-data";
import ProjectDocumentsView from "./ProjectDocumentsView";

export default function ProjectDocumentsLoader({
  projectId, myOrgId,
}: {
  projectId: string;
  myOrgId: string | null;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const overrides = useDocumentOverrides();

  useEffect(() => {
    let active = true;
    (async () => {
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      const list = await fetchProjects();
      if (active) setProjects(list);
    })();
    return () => { active = false; };
  }, []);

  const project: DocumentProject | null = useMemo(() => {
    if (!projects) return null;
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) return null;
    const base = toDocumentProject(projects[idx], idx);
    return overrides[base.id] ? { ...base, files: overrides[base.id] } : base;
  }, [projects, projectId, overrides]);

  if (projects === null) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-[#9CA3AF]">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading documents…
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
          onClick={() => router.push("/admin-documents")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2B5D97] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Documents
        </button>
      </div>
    );
  }

  return <ProjectDocumentsView project={project} />;
}

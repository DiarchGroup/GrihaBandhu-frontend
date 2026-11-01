"use client";
import { useProjectAccess } from "@/lib/client/project-access-context";
import ProjectDocuments from "@/features/documents/project-documents";
export default function DocumentsPage() {
  const { projectId } = useProjectAccess();
  return <ProjectDocuments key={projectId} projectId={projectId} />;
}

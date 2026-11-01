import ProjectDocuments from "@/features/documents/project-documents";
export default function DocumentsTab({ projectId }: { projectId: string }) {
  return <ProjectDocuments key={projectId} projectId={projectId} />;
}

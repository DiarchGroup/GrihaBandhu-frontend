import ProjectDocuments from "@/features/documents/project-documents";
export default function ProjectDocumentsLoader({
  projectId,
}: {
  projectId: string;
  myOrgId: string | null;
}) {
  return <ProjectDocuments key={projectId} projectId={projectId} />;
}

import ProjectDocuments from "@/features/documents/project-documents";
export default async function AccountDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  return project ? (
    <ProjectDocuments key={project} projectId={project} />
  ) : (
    <p>Choose a project from your workspace.</p>
  );
}

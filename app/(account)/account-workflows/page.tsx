import ProjectWorkflows from "@/features/project-workflows/project-workflows";
export default async function AccountWorkflowsPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string | string[] }>;
}) {
  const params = await searchParams;
  const project =
    typeof params.project === "string" && params.project.trim().length <= 200
      ? params.project.trim()
      : null;
  return project ? (
    <ProjectWorkflows key={project} projectId={project} />
  ) : (
    <p>Choose a project from your workspace.</p>
  );
}

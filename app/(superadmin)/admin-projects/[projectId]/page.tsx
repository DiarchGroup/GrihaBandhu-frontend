import ProjectDetailLoader from "../_components/ProjectDetailLoader";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectDetailLoader projectId={projectId} />;
}

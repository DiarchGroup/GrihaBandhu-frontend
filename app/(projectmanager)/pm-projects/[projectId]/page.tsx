import ProjectDetailLoader from "../../../(superadmin)/admin-projects/_components/ProjectDetailLoader";

export const dynamic = "force-dynamic";

// Shared with the admin section; the backend gates what a PM can do on it.
export default async function PMProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectDetailLoader projectId={projectId} backHref="/pm-projects" />;
}

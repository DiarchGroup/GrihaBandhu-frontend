import OrganizationRoster from "@/features/contractors/organization-roster";
import ProjectContractors from "@/features/contractors/project-contractors";
export default async function AccountContractorsPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  return project ? (
    <ProjectContractors projectId={project} />
  ) : (
    <OrganizationRoster />
  );
}

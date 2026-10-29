import AiPlannerTab from "@/app/(orgadmin)/orgadmin-projects/_components/detail/AiPlannerTab";
export default async function AccountPlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  return project ? (
    <AiPlannerTab projectId={project} />
  ) : (
    <p>Choose a project from your workspace.</p>
  );
}

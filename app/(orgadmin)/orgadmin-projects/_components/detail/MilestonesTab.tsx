import ProjectMilestones from "@/features/milestones/project-milestones";
export default function MilestonesTab({ projectId }: { projectId: string }) {
  return <ProjectMilestones key={projectId} projectId={projectId} />;
}

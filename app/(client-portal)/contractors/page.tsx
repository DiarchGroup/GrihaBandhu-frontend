"use client";
import { useProjectAccess } from "@/lib/client/project-access-context";
import ProjectContractors from "@/features/contractors/project-contractors";
export default function ContractorsPage() {
  const { projectId } = useProjectAccess();
  return <ProjectContractors projectId={projectId} />;
}

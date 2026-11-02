"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { useQuery } from "@tanstack/react-query";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { hasPermission, PERMISSIONS, toProjectAccess } from "@/lib/permissions";
import { canDecideProposal } from "./api";
import Consultations from "./consultations";
import Proposals from "./proposals";

export default function ProjectWorkflows({ projectId }: { projectId: string }) {
  return <ProjectWorkflowWorkspace key={projectId} projectId={projectId} />;
}
function ProjectWorkflowWorkspace({ projectId }: { projectId: string }) {
  const access = useQuery({
    queryKey: ["project-workflow-access", projectId],
    queryFn: () => fetchProjectResource<unknown>(projectId, "me"),
    retry: false,
  });
  if (access.isPending)
    return (
      <p role="status" className="workspace-state">
        Checking project workflow access…
      </p>
    );
  if (access.isError)
    return (
      <p role="alert" className="workspace-state">
        {access.error.message}{" "}
        <Button
          dark
          variant="secondary"
          type="button"
          className="underline"
          onClick={() => void access.refetch()}
        >
          Retry project access
        </Button>
      </p>
    );
  if (isForbidden(access.data)) return null;
  const permissions = toProjectAccess(access.data);
  if (!hasPermission(permissions, PERMISSIONS.projectView)) return null;
  return (
    <div className="space-y-7 text-white">
      <PageHeader
        dark
        className="mb-0 min-w-0 flex-1 border-0 pb-0"
        title={<>Consultations and scope proposals</>}
      />
      <Consultations
        projectId={projectId}
        canManage={hasPermission(permissions, PERMISSIONS.projectEdit)}
      />
      {hasPermission(permissions, PERMISSIONS.boqView) && (
        <Proposals
          projectId={projectId}
          canCreate={
            hasPermission(permissions, PERMISSIONS.boqCreateEstimate) &&
            hasPermission(permissions, PERMISSIONS.projectEdit)
          }
          canDecide={canDecideProposal(permissions)}
        />
      )}
    </div>
  );
}

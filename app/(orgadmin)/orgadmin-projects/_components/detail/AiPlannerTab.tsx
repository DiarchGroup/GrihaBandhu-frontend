"use client";

import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { ProjectAccessProvider } from "@/lib/client/project-access-context";
import { hasPermission, PERMISSIONS, toProjectAccess } from "@/lib/permissions";

const PlannerShell = dynamic(() => import("@/features/ai-planner/components/planner-shell").then(m => m.PlannerShell), { loading: () => <p role="status">Loading planner workspace…</p> });

export default function AiPlannerTab({ projectId }: { projectId: string }) {
  const query = useQuery({ queryKey: ["staff-planner-access", projectId], queryFn: () => fetchProjectResource<unknown>(projectId, "me"), retry: false });
  if (query.isPending) return <p role="status">Checking planner access…</p>;
  if (query.isError) return <div role="alert" className="p-5"><p>{query.error.message}</p><button type="button" className="mt-3 underline" onClick={() => void query.refetch()}>Retry planner access</button></div>;
  if (isForbidden(query.data)) return null;
  const access = toProjectAccess(query.data);
  if (!hasPermission(access, PERMISSIONS.drawingView)) return null;
  return <ProjectAccessProvider key={projectId} projectId={projectId} access={access}>
    <section aria-label="Project AI Planner" className="h-[800px] min-h-[60vh] overflow-hidden rounded-2xl border border-white/10"><PlannerShell /></section>
  </ProjectAccessProvider>;
}

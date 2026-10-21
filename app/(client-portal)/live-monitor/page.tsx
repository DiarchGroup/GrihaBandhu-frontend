"use client";
import { useQuery } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import { cameraTitle, toCameras, toToday } from "@/lib/live-monitor";
import PermissionGate from "@/components/dashboard/PermissionGate";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";
import SiteLogFeed from "@/features/site-logs/site-log-feed";

export default function LiveMonitorPage() {
  const { projectId, can } = useProjectAccess();
  const query = useQuery({ queryKey: ["live-monitor", projectId], queryFn: () => fetchProjectResource<unknown>(projectId, "live-monitor"), enabled: !!projectId && can(PERMISSIONS.cameraView), retry: false });
  const data = query.data && !isForbidden(query.data) ? query.data : null;
  const cameras = toCameras(data);
  const today = toToday(data);
  return <PermissionGate permission={PERMISSIONS.cameraView} title="Site monitoring"><DemoRestrictedGate title="Site monitoring">
    <section className="space-y-6 rounded-2xl border border-white/20 bg-[#121214] p-6 text-white">
      <h1 className="text-3xl font-semibold">Site monitoring</h1>
      <p className="text-white/75">Project camera records and site logs. Video streaming, recording, snapshots and AI detection are currently unavailable.</p>
      {query.isPending && <p role="status">Loading site records…</p>}
      {query.isError && <p role="alert">Site records could not be loaded. <button className="underline" onClick={() => query.refetch()}>Retry</button></p>}
      {data !== null && <>
        <dl className="grid gap-3 sm:grid-cols-2"><div><dt>Workers reported today</dt><dd>{today.workersToday ?? "Not reported"}</dd></div><div><dt>Photos reported today</dt><dd>{today.photosToday ?? "Not reported"}</dd></div></dl>
        <h2 className="text-xl">Provisioned camera records</h2>
        {cameras.length ? <ul className="space-y-3">{cameras.map(camera => <li key={camera.id} className="rounded-xl border border-white/20 p-4">{cameraTitle(camera)} · Reported status: {camera.status ?? "Not reported"}</li>)}</ul> : <p>No cameras are provisioned for this project.</p>}
      </>}
      <SiteLogFeed projectId={projectId} />
    </section>
  </DemoRestrictedGate></PermissionGate>;
}

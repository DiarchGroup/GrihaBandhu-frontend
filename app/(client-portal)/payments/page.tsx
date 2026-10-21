"use client";
import { useQuery } from "@tanstack/react-query";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { PERMISSIONS } from "@/lib/permissions";
import PermissionGate from "@/components/dashboard/PermissionGate";
import DemoRestrictedGate from "@/components/dashboard/DemoRestrictedGate";

type Summary = { scheduleTotal: number; paidTotal: number; milestones: { id: string; label: string; status: string; amount_inr: number; date_label?: string }[] };
const inr = (n: unknown) => typeof n === "number" && Number.isFinite(n) ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n) : "Not reported";

export default function PaymentsPage() {
  const { projectId, can } = useProjectAccess();
  const query = useQuery({ queryKey: ["payments", projectId], queryFn: () => fetchProjectResource<Summary>(projectId, "payments"), enabled: !!projectId && can(PERMISSIONS.paymentView), retry: false });
  const data = query.data && !isForbidden(query.data) ? query.data : null;
  return <PermissionGate permission={PERMISSIONS.paymentView} title="Payments"><DemoRestrictedGate title="Payments">
    <section className="space-y-6 rounded-2xl border border-white/20 bg-[#121214] p-6 text-white">
      <h1 className="text-3xl font-semibold">Recorded payments</h1>
      <p className="text-white/75">Payments are recorded and confirmed manually by the project team. Online checkout is currently unavailable.</p>
      {query.isPending && <p role="status">Loading recorded payments…</p>}
      {query.isError && <p role="alert">Recorded payments could not be loaded. <button onClick={() => query.refetch()} className="underline">Retry</button></p>}
      {data && <>
        <dl className="grid gap-4 sm:grid-cols-2"><div><dt>Scheduled total</dt><dd className="text-2xl">{inr(data.scheduleTotal)}</dd></div><div><dt>Recorded paid total</dt><dd className="text-2xl">{inr(data.paidTotal)}</dd></div></dl>
        {Array.isArray(data.milestones) && data.milestones.length ? <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left"><thead><tr><th className="p-3">Milestone</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr></thead><tbody>{data.milestones.map(m => <tr key={m.id} className="border-t border-white/20"><td className="p-3">{m.label}</td><td className="p-3">{inr(m.amount_inr)}</td><td className="p-3">{m.status}</td></tr>)}</tbody></table></div> : <p>No payment milestones have been recorded.</p>}
      </>}
    </section>
  </DemoRestrictedGate></PermissionGate>;
}

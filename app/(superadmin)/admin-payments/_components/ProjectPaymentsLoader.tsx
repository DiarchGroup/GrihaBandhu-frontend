"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchProjects, type Project } from "@/lib/projects";
import { usePaymentOverrides } from "@/lib/payment-installments-store";
import { toPaymentProject, type PaymentProject } from "./payments-data";
import ProjectPaymentsView from "./ProjectPaymentsView";

// Rebuilds the payment project from the org's project list (schedules are
// derived per-project, and the row index sets the PRJ code — so we map the
// whole list and pick our id, keeping codes consistent with the list page).
export default function ProjectPaymentsLoader({
  projectId, myOrgId,
}: {
  projectId: string;
  myOrgId: string | null;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const overrides = usePaymentOverrides();

  useEffect(() => {
    let active = true;
    (async () => {
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      const list = await fetchProjects();
      if (active) setProjects(list);
    })();
    return () => { active = false; };
  }, []);

  const project: PaymentProject | null = useMemo(() => {
    if (!projects) return null;
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) return null;
    const base = toPaymentProject(projects[idx], idx);
    return overrides[base.id] ? { ...base, installments: overrides[base.id] } : base;
  }, [projects, projectId, overrides]);

  if (projects === null) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-[#9CA3AF]">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading payments…
        </span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-[15px] font-semibold text-[#111111]">Project not found</p>
        <p className="text-[13px] text-[#6B7280]">This project may have been removed or you don&apos;t have access.</p>
        <button
          type="button"
          onClick={() => router.push("/admin-payments")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2B5D97] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Payments
        </button>
      </div>
    );
  }

  return <ProjectPaymentsView project={project} />;
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import {
  fetchProjectContacts, fetchProjectPayments, fetchProjects,
  type PaymentInstallment, type Project,
} from "@/lib/projects";
import { toPaymentProject, type PaymentProject } from "./payments-data";
import ProjectPaymentsView from "./ProjectPaymentsView";

// The schedule comes from GET /projects/:id/payments; the project record itself
// from GET /projects. Read-only — the schedule is no longer editable here.
export default function ProjectPaymentsLoader({
  projectId, myOrgId,
}: {
  projectId: string;
  myOrgId: string | null;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [schedule, setSchedule] = useState<PaymentInstallment[]>([]);
  const [phone, setPhone] = useState<string | undefined>(undefined);

  useEffect(() => {
    let active = true;
    (async () => {
      // Org-scoped GET /projects — any org member can read it (no platform-admin 403).
      // The schedule is fetched alongside it; it returns [] on a 403 rather than
      // throwing, so a permission-gated schedule still renders the page.
      const [list, rows, contacts] = await Promise.all([
        fetchProjects(),
        fetchProjectPayments(projectId).catch(() => []),
        // Resolves the client's phone, which GET /projects doesn't carry. It
        // already returns {} on failure, so the header just omits the number.
        fetchProjectContacts(projectId),
      ]);
      if (!active) return;
      setSchedule(rows);
      setPhone(contacts.clientPhone);
      setProjects(list);
    })();
    return () => { active = false; };
  }, [projectId]);

  const project: PaymentProject | null = useMemo(() => {
    if (!projects) return null;
    const found = projects.find((p) => p.id === projectId);
    if (!found) return null;
    return { ...toPaymentProject(found, schedule), customerPhone: phone || found.customerPhone || found.clientPhone };
  }, [projects, projectId, schedule, phone]);

  if (projects === null) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-white/45">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading payments…
        </span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-[15px] font-semibold text-white">Project not found</p>
        <p className="text-[13px] text-white/55">This project may have been removed or you don&apos;t have access.</p>
        <button
          type="button"
          onClick={() => router.push("/orgadmin-payments")}
          className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C9A24D] hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-4" /> Back to Payments
        </button>
      </div>
    );
  }

  return <ProjectPaymentsView project={project} />;
}

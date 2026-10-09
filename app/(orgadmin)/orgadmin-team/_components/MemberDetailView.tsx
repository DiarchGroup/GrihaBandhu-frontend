"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "../../orgadmin-projects/_components/detail/shared";
import type { ProjectTeamMember } from "./team-data";
import { toCamelCase } from "@/lib/utils";

export default function MemberDetailView({
  member, backHref = "/orgadmin-team",
}: {
  member: ProjectTeamMember; backHref?: string;
}) {
  const router = useRouter();
  const initials =
    member.manager.trim().split(/\s+/).map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "—";

  return (
    <section className="flex flex-1 flex-col gap-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => router.push("/orgadmin-team")}
          aria-label="Back to Team"
          className="group inline-flex shrink-0 items-center gap-2 font-medium text-[#C9A24D] transition-colors hover:text-[#E5C158] cursor-pointer"
        >
          {/* Chevron in its own hairline circle, so the arrow reads as a control. */}
          <span className="grid size-5 place-items-center rounded-full ring-1 ring-inset ring-[#C9A24D]/45 transition-colors group-hover:ring-[#C9A24D]">
            <ChevronRight className="size-3 rotate-180" strokeWidth={2.5} />
          </span>
          Team
        </button>
        <ChevronRight className="size-3.5 shrink-0 text-white/30" />
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="max-w-[220px] truncate font-medium text-[#C9A24D] transition-colors hover:text-[#E5C158] cursor-pointer"
        >
          {member.projectName}
        </button>
        <ChevronRight className="size-3.5 shrink-0 text-white/30" />
        <span className="truncate font-medium text-white/70">{member.manager}</span>
      </nav>

      <div className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-6 pb-8 pt-8 shadow-[0_0_26px_-6px_rgba(201,162,77,0.28)]">
        {/* Avatar + status, centred above the field grid. The badge sits below
            the ring rather than overlapping it. */}
        <div className="flex flex-col items-center gap-3">
          <span className="grid size-[86px] shrink-0 place-items-center rounded-full bg-[#141312] font-[Canela,serif] text-[30px] font-bold text-[#C9A24D] ring-1 ring-[#C9A24D]/55">
            {initials}
          </span>
          <StatusBadge status="Active" />
        </div>

        <div className="mt-7 border-t border-white/[0.06] pt-7">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <ReadOnlyField label="User name" value={toCamelCase(member.manager)} />
            <ReadOnlyField label="Email address" value={member.email} />
            <ReadOnlyField label="Phone number" value={member.phone} />
            <ReadOnlyField label="Location" value={toCamelCase(member.location)} />
            <ReadOnlyField label="Project" value={toCamelCase(member.projectName)} />
            {/* The row's own person is the assignee; the project's customer is
                who they report to. */}
            <ReadOnlyField label="Manager" value={toCamelCase(member.customerName)} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-[13px] font-medium text-white/85">{label}</span>
      <p className="truncate rounded-xl border border-white/[0.07] bg-[#131211] px-4 py-3 text-[12.5px] text-white/70">
        {value || "—"}
      </p>
    </div>
  );
}

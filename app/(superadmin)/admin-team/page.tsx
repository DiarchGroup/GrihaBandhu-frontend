export const dynamic = "force-dynamic";

export default function AdminTeamPage() {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <h1 className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight">
        Team
      </h1>
      <p className="text-sm text-[#6B7280] leading-relaxed">
        Manage platform members, roles, and invitations. Add project managers,
        assign access, and review who can reach each organization.
      </p>
    </div>
  );
}

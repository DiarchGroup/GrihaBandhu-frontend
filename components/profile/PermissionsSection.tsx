import { Check, Minus } from "lucide-react";
import { PERMISSION_GROUPS, hasPermission, type ProjectAccess } from "@/lib/permissions";

// Displays the signed-in user's capabilities, scoped per project for assigned roles or organization-wide for admins.

export default function PermissionsSection({
  access,
  scope,
}: {
  access: ProjectAccess | null;
  // Target context for the permissions: a specific project name for assigned roles, or organization/platform for admins.

  scope?: string;
}) {
  // Fallback empty state shown when no project or organization scope is available for the user.

  if (!access) {
    return (
      <section className="rounded-[22px] border border-white/[0.08] bg-[#0D0C0B] px-6 py-7 sm:px-8">
        <h2 className="font-[Canela,serif] text-[17px] font-bold text-white!">Permissions</h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">
          Assigned per project. Open a project to see what you can do on it.
        </p>
      </section>
    );
  }

  const all = PERMISSION_GROUPS.flatMap((g) => g.items);
  const total = all.length;
  const granted = all.filter((i) => hasPermission(access, i.permission)).length;

  return (
    <section className="overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0D0C0B]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-white/[0.06] px-6 py-5 sm:px-8">
        <h2 className="font-[Canela,serif] text-[17px] font-bold text-white!">Permissions</h2>
        <p className="text-[11.5px] text-white/40">
          {granted} of {total} granted
          {scope ? <> on <span className="text-white/60">{scope}</span></> : null}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-px bg-white/[0.05] sm:grid-cols-2 xl:grid-cols-3">
        {PERMISSION_GROUPS.map((group) => (
          <div key={group.area} className="bg-[#0D0C0B] px-6 py-5 sm:px-8">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#C9A24D]">
              {group.area}
            </h3>
            <ul className="mt-3 grid gap-2">
              {group.items.map((item) => (
                <PermissionRow
                  key={item.permission}
                  label={item.label}
                  allowed={hasPermission(access, item.permission)}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

// Renders granted permissions highlighted and denied permissions dimmed to show the full role matrix.
function PermissionRow({ label, allowed }: { label: string; allowed: boolean }) {
  return (
    <li className="flex items-center gap-2.5">
      <span
        aria-hidden
        className={`grid size-4 shrink-0 place-items-center rounded-full ${
          allowed ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-white/[0.05] text-white/25"
        }`}
      >
        {allowed ? <Check className="size-3" strokeWidth={3} /> : <Minus className="size-3" strokeWidth={3} />}
      </span>
      <span className={`text-[12.5px] ${allowed ? "font-medium text-white/85" : "text-white/35"}`}>
        {label}
      </span>
      <span className="sr-only">{allowed ? " — granted" : " — not granted"}</span>
    </li>
  );
}

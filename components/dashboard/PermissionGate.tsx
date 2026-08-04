"use client";

import { ShieldOff } from "lucide-react";
import type { ReactNode } from "react";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import type { Permission } from "@/lib/permissions";

// Full-page guard for a route whose entire purpose needs one permission
// (/payments, /designs, /boq, /live-monitor). A missing permission is not an
// error: the page explains the feature isn't available rather than crashing.
export default function PermissionGate({
  permission,
  title,
  children,
}: {
  permission: Permission | string;
  title: string;
  children: ReactNode;
}) {
  const access = useOptionalProjectAccess();

  if (access?.can(permission) === true) return <>{children}</>;

  return (
    <section
      className="flex flex-1 items-center justify-center px-4 py-16"
      aria-labelledby="gate-title"
    >
      <div className="w-full max-w-[460px] rounded-[20px] border border-[var(--lux-line)] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid size-11 place-items-center rounded-full bg-[#FBF9FC] text-[#2B123C]">
          <ShieldOff className="size-5" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h1 id="gate-title" className="mt-5 text-lg font-medium text-[var(--lux-deep)]">
          {title} isn’t available
        </h1>
        <p className="mt-2 text-[13px] leading-6 text-[var(--lux-moss)] opacity-80">
          Your role on this project doesn’t include access to {title.toLowerCase()}. Contact your
          administrator if you need it.
        </p>
      </div>
    </section>
  );
}

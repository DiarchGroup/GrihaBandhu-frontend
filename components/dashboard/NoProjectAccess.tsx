"use client";

import { ShieldOff, RefreshCw, LogOut } from "lucide-react";
import { useState } from "react";
import { logout } from "@/lib/logout";

// Shown when GET /projects/:projectId 403s or 404s — the id is not valid for
// this caller. Distinct from NoProjectAvailable ("you have no project at all")
// and never a blank dashboard.
export default function NoProjectAccess({
  projectId,
  reason = "forbidden",
}: {
  projectId?: string;
  reason?: "forbidden" | "not-found" | "unavailable";
}) {
  const [retrying, setRetrying] = useState(false);

  const copy =
    reason === "not-found"
      ? "This project no longer exists, or it was never shared with your account."
      : reason === "unavailable"
        ? "We couldn’t reach the project service. This is usually temporary."
        : "Your account doesn’t have access to this project. Ask your administrator to grant you a role on it.";

  return (
    <section
      className="flex flex-1 items-center justify-center px-4 py-16"
      aria-labelledby="no-access-title"
    >
      <div className="w-full max-w-[520px] rounded-[20px] border border-[var(--lux-line)] bg-white p-8 shadow-sm sm:p-10">
        <div className="grid size-12 place-items-center rounded-full bg-[#FBF9FC] text-[#2B123C]">
          <ShieldOff className="size-5" strokeWidth={1.6} aria-hidden="true" />
        </div>

        <h1
          id="no-access-title"
          className="mt-6 text-[26px] font-medium leading-tight tracking-[-0.03em] text-[var(--lux-deep)] sm:text-[30px]"
        >
          {reason === "not-found" ? "Project Not Found" : "No Access to This Project"}
        </h1>

        <p className="mt-3 text-[13px] leading-6 text-[var(--lux-moss)] opacity-80 sm:text-sm">
          {copy}
        </p>

        {projectId && (
          <p className="mt-4 rounded-[10px] bg-[#FAF9FA] px-3 py-2 font-mono text-[11px] text-[#777179] break-all">
            {projectId}
          </p>
        )}

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setRetrying(true);
              window.location.reload();
            }}
            disabled={retrying}
            aria-busy={retrying}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-[#D8D3D9] bg-white px-5 text-[13px] font-medium text-[#2D2830] transition-colors hover:bg-[#FAF9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw className={retrying ? "size-4 animate-spin" : "size-4"} strokeWidth={1.8} aria-hidden="true" />
            {retrying ? "Retrying…" : "Try Again"}
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-[#E5E7EB] bg-[#F8F4FA] px-5 text-[13px] font-medium text-[#2B123C] transition-colors hover:bg-[#F1EAF4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B123C]/15"
          >
            <LogOut className="size-4" strokeWidth={1.8} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>
    </section>
  );
}

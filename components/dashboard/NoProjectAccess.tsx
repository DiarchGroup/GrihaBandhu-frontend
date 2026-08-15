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
    <div className="-mx-4 -mt-6 -mb-12 sm:-mx-8 flex-1 flex flex-col">
      <section
        className="flex min-h-[calc(100vh-84px)] flex-1 items-center justify-center bg-[#0B0B0C] px-4 py-16 w-full"
        aria-labelledby="no-access-title"
      >
      <div className="lux-dark-card max-w-[520px]">
        <div className="grid size-12 place-items-center rounded-full bg-[#C9A24D]/10 text-[#C9A24D]">
          <ShieldOff className="size-5" strokeWidth={1.5} aria-hidden="true" />
        </div>

        <h1
          id="no-access-title"
          className="mt-6 lux-dark-card-title"
        >
          {reason === "not-found" ? "Project Not Found" : "No Access to This Project"}
        </h1>

        <p className="mt-3 lux-dark-card-desc">
          {copy}
        </p>

        {projectId && (
          <p className="mt-4 rounded-[10px] bg-white/5 border border-white/10 px-3 py-2 font-mono text-[11px] text-white/40 break-all">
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
            className="lux-btn-gold"
          >
            <RefreshCw className={retrying ? "size-4 animate-spin" : "size-4"} strokeWidth={2} aria-hidden="true" />
            {retrying ? "Retrying…" : "Try Again"}
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="lux-btn-dark"
          >
            <LogOut className="size-4" strokeWidth={2} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>
    </section>
    </div>
  );
}

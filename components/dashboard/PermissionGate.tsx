"use client";

import { ShieldOff, Copy, Check, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { CUSTOMER_PORTAL_PERMISSIONS, type Permission } from "@/lib/permissions";
import { isAdminCreatedProject, isProjectDetailsFilled } from "@/lib/demo";

const ADMIN_EMAIL = "info@grihabandhu.com";
const ADMIN_PHONE = "+91 8299 288 112";

// Full-page guard for a route whose entire purpose needs one permission
// (/payments, /designs, /boq, /live-monitor). A missing permission is not an
// error: the page explains the feature isn't available rather than crashing.
// Styled to match NoProjectAvailable so both dead-ends read as one system.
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

  // 1. Explicit permission granted by RBAC
  if (access?.can(permission) === true) return <>{children}</>;

  // 2. Active project in customer portal:
  // When an admin creates a project, the dashboard loads the project details.
  // Other pages in the customer portal should load in the same way,
  // rather than showing "not available" when permissions are unpopulated/empty.
  let queryProjectId = "";
  let storedProjectId = "";
  if (typeof window !== "undefined") {
    try {
      queryProjectId = new URLSearchParams(window.location.search).get("project")?.trim() || "";
      storedProjectId =
        localStorage.getItem("grb_last_admin_project")?.trim() ||
        sessionStorage.getItem("grb_last_admin_project")?.trim() ||
        localStorage.getItem("grihabandhu_active_project_id")?.trim() ||
        sessionStorage.getItem("grihabandhu_active_project_id")?.trim() ||
        "";
    } catch {}
  }

  const projectId = queryProjectId || access?.projectId?.trim() || storedProjectId || "";
  const hasProject = Boolean(projectId);
  const permissionsList = access?.access?.permissions ?? [];
  const hasNoPermissions = permissionsList.length === 0;
  const adminCreated =
    hasProject &&
    (isAdminCreatedProject(projectId) || isProjectDetailsFilled(projectId));
  const isCustomerPortalPermission = CUSTOMER_PORTAL_PERMISSIONS.includes(
    permission as any
  );

  if (hasProject && isCustomerPortalPermission && (adminCreated || hasNoPermissions)) {
    return <>{children}</>;
  }

  return <PermissionDenied title={title} />;
}

function PermissionDenied({ title }: { title: string }) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null);

  const handleRefresh = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    window.location.reload();
  };

  const copyToClipboard = async (text: string, field: "email" | "phone") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setCopiedField(null);
    }
  };

  return (
    <div className="-mx-4 -mt-6 -mb-12 sm:-mx-8 flex-1 flex flex-col">
      <section
        className="relative isolate flex min-h-[calc(100dvh-84px)] flex-1 items-center justify-center overflow-hidden border-t border-white/[0.04] bg-[#0B0B0C] px-4 py-7 font-sans sm:px-6 w-full"
        aria-labelledby="gate-title"
      >
      <Image
        src="/images/hero-villa-construction.webp"
        alt=""
        fill
        className="pointer-events-none -z-30 object-cover object-center opacity-30 grayscale mix-blend-luminosity"
        priority
      />
      <div className="lux-dark-bg-overlay" aria-hidden="true" />
      <div className="lux-dark-bg-glow" aria-hidden="true" />

      <div className="lux-dark-card max-w-[600px]">
        <div className="grid size-12 place-items-center rounded-full bg-[#C9A24D]/10 text-[#C9A24D]" aria-hidden="true">
          <ShieldOff className="size-[22px]" strokeWidth={1.5} />
        </div>

        <h1
          id="gate-title"
          className="mt-6 lux-dark-card-title"
        >
          {title} isn’t available
        </h1>

        <p className="mt-4 max-w-[460px] lux-dark-card-desc">
          Your role on this project doesn’t include access to {title.toLowerCase()}. Contact your
          administrator if you need it.
        </p>

        <div className="mt-8 border-y border-white/[0.04] py-5">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#C9A24D]/70">
            Administrator Contact
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:divide-x sm:divide-white/[0.08]">
            {/* Email */}
            <div className="group flex min-w-0 items-end justify-between gap-3 sm:pr-4">
              <a
                href={`mailto:${ADMIN_EMAIL}`}
                className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
              >
                <span className="block text-[11px] text-white/40">Email</span>
                <span className="mt-1 block truncate text-[13px] font-medium text-white hover:text-[#C9A24D] transition-colors sm:text-sm">
                  {ADMIN_EMAIL}
                </span>
              </a>
              <button
                type="button"
                onClick={() => copyToClipboard(ADMIN_EMAIL, "email")}
                aria-label="Copy email address"
                title="Copy email address"
                className="grid size-8 shrink-0 place-items-center rounded-[8px] text-white/30 transition-[color,background-color] duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30 cursor-pointer"
              >
                {copiedField === "email" ? (
                  <Check className="size-3.5 text-[#C9A24D]" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Phone */}
            <div className="group flex min-w-0 items-end justify-between gap-3 sm:pl-4">
              <a
                href={`tel:${ADMIN_PHONE.replace(/\s+/g, "")}`}
                className="min-w-0 flex-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30"
              >
                <span className="block text-[11px] text-white/40">Phone</span>
                <span className="mt-1 block truncate text-[13px] font-medium text-white hover:text-[#C9A24D] transition-colors sm:text-sm">
                  {ADMIN_PHONE}
                </span>
              </a>
              <button
                type="button"
                onClick={() => copyToClipboard(ADMIN_PHONE, "phone")}
                aria-label="Copy phone number"
                title="Copy phone number"
                className="grid size-8 shrink-0 place-items-center rounded-[8px] text-white/30 transition-[color,background-color] duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]/30 cursor-pointer"
              >
                {copiedField === "phone" ? (
                  <Check className="size-3.5 text-[#C9A24D]" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 max-w-[490px] text-[12px] leading-5 text-white/50 sm:text-[13px]">
          {title} will appear here automatically once your administrator grants your role access.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="lux-btn-gold"
          >
            {isRefreshing ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="size-4" strokeWidth={2} aria-hidden="true" />
            )}
            {isRefreshing ? "Checking Access…" : "Refresh Access"}
          </button>
          <Link
            href="/dashboard"
            style={{ color: "#ffffff" }}
            className="lux-btn-dark"
          >
            <ArrowLeft className="size-4 text-white" strokeWidth={2} aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>

        <p className="mt-8 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-white/30">
          Secure <span className="mx-1.5">•</span> Reliable <span className="mx-1.5">•</span> Built for Construction
        </p>
      </div>
    </section>
    </div>
  );
}

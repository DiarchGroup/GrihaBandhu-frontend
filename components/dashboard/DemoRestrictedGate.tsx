"use client";

import React, { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Copy,
  Check,
  Mail,
  Phone,
} from "lucide-react";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { useQuery } from "@tanstack/react-query";
import { isForbidden } from "@/lib/client/project-data";
import { isDemoProject } from "@/lib/demo";

export { isDemoProject };

const ADMIN_EMAIL = "Info@grihabandhu.com";
const ADMIN_PHONE = "+91 8299 288 112";

interface FeaturePreviewInfo {
  image: string;
  alt: string;
  tag: string;
  desc: string;
  objectPosition?: string;
}

const FEATURE_PREVIEWS: Record<string, FeaturePreviewInfo> = {
  "Live Monitor": {
    image: "/customer/preview-live-monitor.webp",
    alt: "Live Monitor 24×7 Camera Surveillance",
    tag: "24×7 Live Camera Feeds",
    desc: "AI-assisted multi-angle site monitoring with real-time health alerts.",
    objectPosition: "center top",
  },
  "BOQ Estimator": {
    image: "/customer/preview-boq.webp",
    alt: "BOQ Estimator & Budget Breakdown",
    tag: "Itemized Cost Breakdown",
    desc: "Transparent material, labor, and finishing estimate calculations.",
    objectPosition: "center top",
  },
  "Material Hub": {
    image: "/customer/preview-material-hub.webp",
    alt: "Material Hub & Procurement Logs",
    tag: "Certified Material Batches",
    desc: "End-to-end dispatch, delivery, and testing logs for all materials.",
    objectPosition: "center top",
  },
  "Payments": {
    image: "/customer/preview-payments.webp",
    alt: "Payments & Escrow Billing Overview",
    tag: "Milestone Escrow Billing",
    desc: "Secure stage-wise milestone approvals and verified GST billing.",
    objectPosition: "center top",
  },
};

interface DemoRestrictedGateProps {
  title: string;
  children: ReactNode;
  projectIdOverride?: string;
  emailLabel?: string;
}

function Frosted3DLock() {
  return (
    <svg
      viewBox="0 0 160 160"
      className="size-13 sm:size-14 drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        {/* Shackle gradients */}
        <linearGradient id="shackle-base" x1="45" y1="20" x2="115" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3E4047" />
          <stop offset="45%" stopColor="#24262B" />
          <stop offset="100%" stopColor="#141518" />
        </linearGradient>

        <linearGradient id="shackle-highlight" x1="52" y1="22" x2="108" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="40%" stopColor="#B0B5C2" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
        </linearGradient>

        {/* Body gradients */}
        <linearGradient id="body-base" x1="80" y1="64" x2="80" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#32343B" />
          <stop offset="25%" stopColor="#23252A" />
          <stop offset="70%" stopColor="#191A1E" />
          <stop offset="100%" stopColor="#111214" />
        </linearGradient>

        <linearGradient id="body-rim" x1="80" y1="64" x2="80" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="15%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="85%" stopColor="#000000" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>

        {/* Top glossy sheen */}
        <radialGradient id="specular-glow" cx="80" cy="72" r="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
        </radialGradient>

        {/* Keyhole socket ring */}
        <radialGradient id="socket-ring" cx="80" cy="99" r="16" gradientUnits="userSpaceOnUse">
          <stop offset="60%" stopColor="#22242A" />
          <stop offset="90%" stopColor="#3A3D46" />
          <stop offset="100%" stopColor="#16171B" />
        </radialGradient>

        <filter id="lock-shadow-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>

      {/* Ambient occlusion beneath lock */}
      <ellipse cx="80" cy="138" rx="44" ry="8" fill="#000000" fillOpacity="0.8" filter="url(#lock-shadow-blur)" />

      {/* Shackle (3D inverted U arch) */}
      <path
        d="M 54 80 V 48 C 54 33.6 65.6 22 80 22 C 94.4 22 106 33.6 106 48 V 80"
        stroke="#0E0F12"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d="M 54 80 V 48 C 54 33.6 65.6 22 80 22 C 94.4 22 106 33.6 106 48 V 80"
        stroke="url(#shackle-base)"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M 57 78 V 48 C 57 35.3 67.3 25 80 25 C 92.7 25 103 35.3 103 48 V 78"
        stroke="#000000"
        strokeWidth="3"
        strokeOpacity="0.35"
        strokeLinecap="round"
      />
      {/* Specular curved gleam along top arch */}
      <path
        d="M 56 50 C 58 36 68 24 80 24 C 88 24 96 28 99 35"
        stroke="url(#shackle-highlight)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Padlock Body (Glossy 3D squircle) */}
      <rect
        x="35"
        y="65"
        width="90"
        height="68"
        rx="20"
        fill="url(#body-base)"
        stroke="url(#body-rim)"
        strokeWidth="1.2"
      />

      {/* Top frosted glass reflection */}
      <path
        d="M 39 82 C 39 72.5 46.5 66.5 56 66.5 H 104 C 113.5 66.5 121 72.5 121 82 C 112 87 97 89 80 89 C 63 89 48 87 39 82 Z"
        fill="url(#specular-glow)"
      />

      {/* Top edge rim light */}
      <path
        d="M 50 66.5 H 110"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />

      {/* Central Keyhole Bezel Ring */}
      <circle
        cx="80"
        cy="99"
        r="15"
        fill="url(#socket-ring)"
        stroke="#4E525C"
        strokeWidth="0.8"
        strokeOpacity="0.6"
      />
      <circle
        cx="80"
        cy="99"
        r="12.5"
        fill="#121316"
        stroke="#08090A"
        strokeWidth="1.5"
      />

      {/* Keyhole slot */}
      <circle cx="80" cy="97" r="4.5" fill="#050506" />
      <path
        d="M 77.8 97 L 76.5 104 C 76.5 105 77.3 106 78.5 106 H 81.5 C 82.7 106 83.5 105 83.5 104 L 82.2 97 Z"
        fill="#050506"
      />
      <path
        d="M 77.2 105.5 H 82.8"
        stroke="#FFFFFF"
        strokeWidth="0.8"
        strokeOpacity="0.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DemoRestrictedGate({
  title,
  children,
  projectIdOverride,
  emailLabel = "Email",
}: DemoRestrictedGateProps) {
  const access = useOptionalProjectAccess();
  const searchParams = useSearchParams();
  let searchPid = searchParams?.get("project") || "";
  let storedPid = "";
  if (typeof window !== "undefined") {
    try {
      if (!searchPid) {
        searchPid = new URLSearchParams(window.location.search).get("project")?.trim() || "";
      }
      storedPid =
        localStorage.getItem("grb_last_admin_project")?.trim() ||
        sessionStorage.getItem("grb_last_admin_project")?.trim() ||
        localStorage.getItem("grihabandhu_active_project_id")?.trim() ||
        sessionStorage.getItem("grihabandhu_active_project_id")?.trim() ||
        "";
    } catch {}
  }
  const projectId = projectIdOverride || searchPid || access?.projectId || storedPid || "";
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null);

  const isAccessProjectMatch = Boolean(
    access?.project && (!projectIdOverride || projectIdOverride === access.projectId)
  );
  const initialProjectData = isAccessProjectMatch ? access?.project : undefined;

  const { data: project } = useQuery({
    queryKey: ["project-bff", projectId],
    queryFn: async () => {
      if (!projectId) return null;
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`);
        if (res.ok) return await res.json();
      } catch {
        // fallback
      }
      return null;
    },
    initialData: initialProjectData as any,
    enabled: !!projectId,
    retry: false,
  });

  const effectiveProject = (!isForbidden(project) && project) || initialProjectData || null;

  const isDemo =
    access?.isDemo !== undefined && (!projectIdOverride || projectIdOverride === access.projectId)
      ? access.isDemo
      : isDemoProject(projectId, effectiveProject);

  useEffect(() => {
    if (!isDemo && typeof window !== "undefined" && projectId) {
      try {
        sessionStorage.removeItem("isDemoProject");
        localStorage.removeItem("isDemoProject");
        sessionStorage.removeItem(`grihabandhu_demo_form_project_${projectId}`);
        localStorage.removeItem(`grihabandhu_demo_form_project_${projectId}`);
        if (sessionStorage.getItem("grihabandhu_last_demo_form_project_id") === projectId) {
          sessionStorage.removeItem("grihabandhu_last_demo_form_project_id");
        }
        if (localStorage.getItem("grihabandhu_last_demo_form_project_id") === projectId) {
          localStorage.removeItem("grihabandhu_last_demo_form_project_id");
        }
      } catch {
        // ignore
      }
    }
  }, [isDemo, projectId]);

  const handleCopy = async (field: "email" | "phone", text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(null);
    }
  };

  if (!isDemo) {
    return <>{children}</>;
  }

  const defaultPreview: FeaturePreviewInfo = {
    image: "/customer/preview-live-monitor.webp",
    alt: `${title} Preview`,
    tag: `${title} Preview`,
    desc: `Contact the administrator to explore the full capabilities of ${title.toLowerCase()}.`,
  };
  const preview = FEATURE_PREVIEWS[title] || defaultPreview;

  return (
    <div className="relative min-h-[calc(100vh-84px)] w-full overflow-hidden isolate">
      {/* Soft Blurred Page Content in Background */}
      <div
        className="pointer-events-none select-none filter blur-[6px] opacity-75 transition-all duration-500 scale-[0.998] origin-top"
        aria-hidden="true"
      >
        {children}
      </div>

      {/* Dark Translucent Backdrop Overlay */}
      <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[3px] pointer-events-none" />

      {/* Floating Centered Luxury Modal Frame */}
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 pointer-events-none select-none">
        {/* Outer Container with Bronze/Gold Outline - increased width so full image can be seen */}
        <div className="relative w-full max-w-[420px] sm:max-w-[960px] md:max-w-[1020px] lg:max-w-[1060px] sm:h-[384px] rounded-[24px] sm:rounded-[28px] border border-[#C5A059]/35 bg-[#0E0E10]/95 backdrop-blur-2xl p-3 sm:p-3.5 shadow-[0_25px_80px_rgba(0,0,0,0.95),0_0_40px_rgba(197,160,89,0.12)] flex flex-col sm:flex-row items-stretch gap-3 sm:gap-3.5 pointer-events-auto select-auto animate-in fade-in zoom-in-95 duration-200">

          {/* Left Column: Full Feature Preview (Increased width for zero clipping & uniform height) */}
          <div className="relative w-full sm:w-[59%] md:w-[60%] lg:w-[61%] sm:h-full rounded-[18px] sm:rounded-[22px] bg-[#141417] border border-white/[0.06] p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 shadow-inner">
            {/* Top Bar: macOS window dots & live feature tag */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-red-500/80" />
                <span className="size-2 rounded-full bg-amber-500/80" />
                <span className="size-2 rounded-full bg-emerald-500/80" />
                <span className="ml-1.5 text-[11px] font-medium text-zinc-400">
                  {title} Preview
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-medium text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {preview.tag}
              </span>
            </div>

            {/* Full Screenshot / Asset Chamber (Uses full space with zero clipping) */}
            <div className="relative w-full flex-1 min-h-[220px] sm:min-h-[262px] sm:max-h-[265px] overflow-hidden rounded-[12px] sm:rounded-[14px] border border-white/10 bg-[#0A0A0D] shadow-lg">
              <img
                src={preview.image}
                alt={preview.alt}
                className="w-full h-full object-cover block"
                style={{ objectPosition: preview.objectPosition || "center top" }}
              />
            </div>

            {/* Caption underneath screenshot */}
            <p className="text-[10.5px] sm:text-[11px] text-zinc-400 leading-snug">
              {preview.desc}
            </p>
          </div>

          {/* Right Column: Gate Info, Actions & Admin Contact */}
          <div className="flex-1 sm:h-full flex flex-col gap-2.5 sm:gap-3 justify-between">
            {/* Main Content Card: Lock + Title + Description + Buttons */}
            <div className="relative w-full flex-1 rounded-[18px] sm:rounded-[22px] bg-[#18181A] border border-white/[0.04] px-5 py-4 sm:px-6 sm:py-5 flex flex-col items-center justify-center text-center shadow-inner">
              {/* Halo Background Well with 3D Lock */}
              <div className="relative size-16 sm:size-18 rounded-full bg-[#121214] flex items-center justify-center mb-2 sm:mb-2.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] border border-white/[0.03]">
                <div className="absolute inset-0 rounded-full bg-white/[0.015] pointer-events-none" />
                <Frosted3DLock />
              </div>

              {/* Title & Description */}
              <h3 className="font-serif text-[18px] sm:text-[20px] font-normal text-[#D2AB67] tracking-normal leading-tight mb-1">
                {title}
              </h3>
              <p className="text-[11px] sm:text-[11.5px] text-zinc-400 font-normal leading-relaxed max-w-[280px] mb-3.5 sm:mb-4">
                You are on <span className="font-medium text-zinc-300">Demo Project</span>. Contact the administrator to see full feature of {title.toLowerCase()}.
              </p>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 w-full max-w-[320px]">
                {/* Primary Amber-Gold Pill Button */}
                <Link
                  href={projectId ? `/ai-planner?project=${encodeURIComponent(projectId)}` : "/ai-planner"}
                  className="flex-1 inline-flex h-9 sm:h-9.5 items-center justify-center rounded-full bg-gradient-to-b from-[#D89F38] via-[#C98F2B] to-[#A66F17] hover:brightness-105 active:scale-[0.98] text-white text-[11px] sm:text-[11.5px] font-medium tracking-wide shadow-[0_4px_14px_rgba(216,159,56,0.22)] transition-all whitespace-nowrap"
                >
                  Explore AI planner
                </Link>

                {/* Secondary Dark Pill Button */}
                <Link
                  href={projectId ? `/dashboard?project=${encodeURIComponent(projectId)}` : "/dashboard"}
                  className="flex-1 inline-flex h-9 sm:h-9.5 items-center justify-center rounded-full border border-white/10 bg-[#1C1C1F] hover:bg-[#25252A] active:scale-[0.98] text-zinc-200 text-[11px] sm:text-[11.5px] font-medium tracking-wide transition-all whitespace-nowrap"
                >
                  Back to dashboard
                </Link>
              </div>
            </div>

            {/* Bottom Panel: Contact Info (Email & Phone) */}
            <div className="w-full rounded-[14px] sm:rounded-[16px] bg-[#18181A] border border-white/[0.04] p-2.5 sm:p-3">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 divide-x divide-white/[0.06]">
                {/* Email Column */}
                <div className="flex flex-col gap-0.5 pr-2">
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <Mail className="size-3 text-[#D2AB67] shrink-0" />
                    <span className="text-[10px] sm:text-[10.5px] font-medium tracking-tight">
                      {emailLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("email", ADMIN_EMAIL)}
                      className="ml-auto inline-flex items-center justify-center text-zinc-500 hover:text-[#D2AB67] transition-colors p-0.5"
                      title="Copy Email"
                      aria-label="Copy Email"
                    >
                      {copiedField === "email" ? (
                        <Check className="size-3 text-[#D2AB67]" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                  <a
                    href={`mailto:${ADMIN_EMAIL}`}
                    className="text-[11px] sm:text-[11.5px] font-medium text-white hover:text-[#D2AB67] transition-colors truncate"
                    title={ADMIN_EMAIL}
                  >
                    {ADMIN_EMAIL}
                  </a>
                </div>

                {/* Phone Column */}
                <div className="flex flex-col gap-0.5 pl-2.5 sm:pl-3">
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <Phone className="size-3 text-[#D2AB67] shrink-0" />
                    <span className="text-[10px] sm:text-[10.5px] font-medium tracking-tight">
                      Phone
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("phone", ADMIN_PHONE)}
                      className="ml-auto inline-flex items-center justify-center text-zinc-500 hover:text-[#D2AB67] transition-colors p-0.5"
                      title="Copy Phone"
                      aria-label="Copy Phone"
                    >
                      {copiedField === "phone" ? (
                        <Check className="size-3 text-[#D2AB67]" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                  <a
                    href={`tel:${ADMIN_PHONE.replace(/\s+/g, "")}`}
                    className="text-[11px] sm:text-[11.5px] font-medium text-white hover:text-[#D2AB67] transition-colors truncate"
                    title={ADMIN_PHONE}
                  >
                    {ADMIN_PHONE}
                  </a>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>


    </div>
  );
}

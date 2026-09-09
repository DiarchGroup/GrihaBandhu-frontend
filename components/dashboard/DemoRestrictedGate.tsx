"use client";

import React, { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Copy,
  Check,
  Mail,
  Phone,
  Lock,
} from "lucide-react";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { useQuery } from "@tanstack/react-query";
import { isForbidden } from "@/lib/client/project-data";
import { isDemoProject, isProjectDetailsFilled } from "@/lib/demo";

export { isDemoProject };

const ADMIN_EMAIL = "info@grihabandhu.com";
const ADMIN_PHONE = "+91 90318 45736";

interface DemoRestrictedGateProps {
  title: string;
  children: ReactNode;
  projectIdOverride?: string;
}

export default function DemoRestrictedGate({
  title,
  children,
  projectIdOverride,
}: DemoRestrictedGateProps) {
  const access = useOptionalProjectAccess();
  const searchParams = useSearchParams();
  const queryProjectId = searchParams?.get("project") || "";
  const projectId = projectIdOverride || access?.projectId || queryProjectId || "";
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null);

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
    enabled: !!projectId,
    retry: false,
  });

  const isDemo = isDemoProject(projectId, !isForbidden(project) ? project : null);
  const isUnlocked = isProjectDetailsFilled(projectId, project);

  useEffect(() => {
    if (!isDemo && typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("isDemoProject");
        localStorage.removeItem("isDemoProject");
      } catch {
        // ignore
      }
    }
  }, [isDemo]);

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

  return (
    <div className="relative min-h-[calc(100vh-84px)] w-full overflow-hidden isolate">
      {/* Soft Blurred Page Content in Background */}
      <div
        className="pointer-events-none select-none filter blur-[1px] opacity-90 transition-all duration-500 scale-[0.998] origin-top"
        aria-hidden="true"
      >
        {children}
      </div>

      {/* Light Translucent Overlay */}
      <div className="fixed inset-0 z-[90] bg-black/15 pointer-events-none" />

      {/* Floating Middle-Top Luxury Capsule Bar */}
      <div className="fixed top-[92px] left-1/2 -translate-x-1/2 z-[100] w-[94vw] sm:w-full max-w-[960px] animate-slideDownFromTop select-none pointer-events-auto">
        <div className="relative rounded-[24px] sm:rounded-[28px] border border-[#C9A24D]/40 bg-[#121214]/95 backdrop-blur-md px-4.5 py-3.5 sm:px-6 sm:py-4 shadow-[0_20px_50px_rgba(0,0,0,0.95),0_0_35px_rgba(201,162,77,0.15)] flex flex-col gap-3 sm:gap-3.5">
          
          {/* Top Row: Lock Icon | Title + Subtext | CTAs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            
            {/* Left: Lock Icon + Title & Description */}
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
              <div className="size-10 sm:size-11 rounded-full bg-[#C9A24D]/10 border border-[#C9A24D]/60 flex items-center justify-center text-[#E5C158] shrink-0 shadow-[0_0_15px_rgba(201,162,77,0.2)]">
                <Lock className="size-4.5 text-[#E5C158]" strokeWidth={2} />
              </div>

              <div className="w-px h-9 bg-white/10 shrink-0 hidden sm:block" />

              <div className="flex flex-col min-w-0">
                <h3 className="font-serif text-[18px] sm:text-[20px] font-bold text-[#E5C158] tracking-tight leading-tight">
                  {title}
                </h3>
                <p className="text-[11.5px] sm:text-[12.5px] text-zinc-300/90 leading-snug mt-0.5">
                  You are on a <strong className="text-white font-semibold">Demo Project</strong>. Contact the administrator to see full features of {title}.
                </p>
              </div>
            </div>

            {/* Right CTAs */}
            <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
              <Link
                href={projectId ? `/ai-planner?project=${encodeURIComponent(projectId)}` : "/ai-planner"}
                className="inline-flex h-8 sm:h-8.5 items-center justify-center rounded-full bg-[#E5C383] hover:bg-[#EDCF95] px-3.5 sm:px-4 text-[11.5px] sm:text-[12px] font-semibold text-black transition-all active:scale-[0.98] shadow-[0_2px_12px_rgba(229,195,131,0.25)] whitespace-nowrap"
              >
                <span>Explore AI Planner</span>
              </Link>

              <Link
                href={projectId ? `/dashboard?project=${encodeURIComponent(projectId)}` : "/dashboard"}
                className="inline-flex h-8 sm:h-8.5 items-center justify-center rounded-full border border-white/20 bg-white/5 hover:bg-white/10 px-3.5 sm:px-4 text-[11.5px] sm:text-[12px] font-medium text-white transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>

          {/* Horizontal Hairline Divider */}
          <div className="w-full h-px bg-white/10" />

          {/* Bottom Row: 50/50 Equal Columns for Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6 w-full items-center pt-0.5">
            
            {/* Email Column (Left 50%) */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pr-0 sm:pr-4 sm:border-r sm:border-white/10">
              <div className="size-8 sm:size-9 rounded-full bg-white/[0.04] border border-[#C9A24D]/35 flex items-center justify-center text-[#C9A24D] shrink-0">
                <Mail className="size-3.5 text-[#C9A24D]" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[9.5px] text-zinc-400 font-bold tracking-wider uppercase leading-none mb-0.5">
                  EMAIL
                </span>
                <a
                  href={`mailto:${ADMIN_EMAIL}`}
                  className="block text-[12.5px] sm:text-[13.5px] font-semibold text-white hover:text-[#C9A24D] transition-colors truncate"
                >
                  {ADMIN_EMAIL}
                </a>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("email", ADMIN_EMAIL)}
                className="grid size-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/60 hover:border-[#C9A24D]/50 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                title="Copy Email"
                aria-label="Copy Email"
              >
                {copiedField === "email" ? (
                  <Check className="size-3 text-[#C9A24D]" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
            </div>

            {/* Phone Column (Right 50%) */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pl-0 sm:pl-2">
              <div className="size-8 sm:size-9 rounded-full bg-white/[0.04] border border-[#C9A24D]/35 flex items-center justify-center text-[#C9A24D] shrink-0">
                <Phone className="size-3.5 text-[#C9A24D]" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[9.5px] text-zinc-400 font-bold tracking-wider uppercase leading-none mb-0.5">
                  PHONE
                </span>
                <a
                  href={`tel:${ADMIN_PHONE.replace(/\s+/g, "")}`}
                  className="block text-[12.5px] sm:text-[13.5px] font-semibold text-white hover:text-[#C9A24D] transition-colors truncate"
                >
                  {ADMIN_PHONE}
                </a>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("phone", ADMIN_PHONE)}
                className="grid size-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/60 hover:border-[#C9A24D]/50 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                title="Copy Phone"
                aria-label="Copy Phone"
              >
                {copiedField === "phone" ? (
                  <Check className="size-3 text-[#C9A24D]" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

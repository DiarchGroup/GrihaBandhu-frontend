"use client";

import { Mail, Phone, RefreshCw, ArrowUpRight } from "lucide-react";
import { logout } from "@/lib/logout";

interface NoProjectAvailableProps {
  email?: string;
  phone?: string;
  onRetry?: () => void;
}

export default function NoProjectAvailable({
  email = "info@grihabandhu.com",
  phone = "+91 90318 45736",
  onRetry,
}: NoProjectAvailableProps) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 select-none animate-fadeIn">
      {/* Compact Professional Card */}
      <div className="w-full max-w-[440px] bg-white rounded-2xl border border-[#E5E7EB] p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.05)] text-center flex flex-col items-center relative overflow-hidden">
        
        {/* Subtle Accent Line at Top */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#2B123C] via-[#7C3AED] to-[#D9822B]" />
        

        {/* Title */}
        <h1 className="text-xl font-extrabold text-[#111827] tracking-tight mb-1.5">
          No Project Available
        </h1>

        {/* Description */}
        <p className="text-xs text-[#6B7280] leading-relaxed max-w-[340px] mb-5">
          You are currently not assigned to any active construction project or organization. Contact your project administrator below to request access.
        </p>

        {/* Compact Contact Options */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5 text-left">
          {/* Email Card */}
          <a
            href={`mailto:${email}`}
            className="flex flex-col p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] hover:border-[#7C3AED]/50 hover:bg-white transition-all group relative"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                <Mail className="size-3 text-[#7C3AED]" /> Email
              </div>
              <ArrowUpRight className="size-3 text-[#9CA3AF] group-hover:text-[#7C3AED] transition-colors" />
            </div>
            <p className="text-xs font-bold text-[#111827] truncate">{email}</p>
          </a>

          {/* Phone Card */}
          <a
            href={`tel:${phone.replace(/\s+/g, "")}`}
            className="flex flex-col p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] hover:border-[#16A34A]/50 hover:bg-white transition-all group relative"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                <Phone className="size-3 text-[#16A34A]" /> Phone
              </div>
              <ArrowUpRight className="size-3 text-[#9CA3AF] group-hover:text-[#16A34A] transition-colors" />
            </div>
            <p className="text-xs font-bold text-[#111827] truncate">{phone}</p>
          </a>
        </div>

        {/* Bottom Actions */}
        <div className="w-full flex items-center gap-2">
          <button
            type="button"
            onClick={onRetry || (() => window.location.reload())}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#374151] hover:bg-[#F9FAFB] hover:text-[#111827] transition-all cursor-pointer shadow-sm"
          >
            <RefreshCw className="size-3.5 text-[#6B7280]" /> Refresh Status
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] transition-all cursor-pointer shadow-sm"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

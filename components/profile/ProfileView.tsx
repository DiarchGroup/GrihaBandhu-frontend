"use client";

import {
  Mail,
  Phone,
  Building2,
  ShieldCheck,
  MapPin,
  Copy,
  Check,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

//Reusable read-only profile component populated by `/auth/me` across all portal sections.

export default function ProfileView({
  name,
  email,
  phone,
  role,
  orgName,
  location = "",
  fallbackInitials = "GB",
}: {
  name: string;
  email: string;
  phone: string;
  role: string;
  orgName: string;
  location?: string;
  fallbackInitials?: string;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || fallbackInitials;

  // Capitalizes raw organization role strings (e.g., "admin" → "Admin") while keeping formatted labels intact.

  const roleLabel = role
    ? role.replace(/\b[a-z]/g, (c) => c.toUpperCase())
    : "";

  return (
    <>
      <h1 className="font-[Canela,serif] text-[22px] font-bold leading-none text-white!">
        Profile
      </h1>
      <Link
        href="/account-preferences"
        className="text-sm text-white underline"
      >
        Notification and privacy preferences
      </Link>

      <section className="overflow-hidden rounded-[22px] border border-[#C9A24D]/45 bg-[#0D0C0B] shadow-[0_0_26px_-8px_rgba(201,162,77,0.35)]">
        {/* Identity band: the name is the heading here, not a form field. */}
        <div className="relative flex flex-col items-center gap-4 border-b border-white/[0.06] px-6 pb-7 pt-9 sm:flex-row sm:items-end sm:gap-5 sm:px-8">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#C9923B]/18 via-[#C9923B]/5 to-transparent" />

          <span className="relative grid size-[92px] shrink-0 place-items-center rounded-full bg-[#161412] font-[Canela,serif] text-[28px] font-bold text-[#E5C158] ring-1 ring-[#C9A24D]/45">
            {initials}
            {/* Presence dot on the ring, so it can't cover the initials. */}
            <span
              title="Online"
              className="absolute bottom-1 right-1 size-3.5 rounded-full bg-[#22C55E] ring-2 ring-[#0D0C0B]"
            />
          </span>

          <div className="relative min-w-0 flex-1 text-center sm:pb-1 sm:text-left">
            <h2 className="truncate font-[Canela,serif] text-[24px] font-bold leading-tight text-white!">
              {name || "-"}
            </h2>
            <span className="mt-3 block h-px w-10 bg-[#C9A24D]/45 mx-auto sm:mx-0" />
            {/* Set as a caption rather than a badge: the role is a title, and
                letter-spaced small caps read as one instead of a status chip. */}
            <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#C9A24D]">
              {roleLabel || "-"}
            </p>
          </div>
        </div>

        {/* Role appears as the caption above too; repeated here so every
            detail has a labelled field, which is where people look for it. */}
        <dl className="grid grid-cols-1 gap-px bg-white/[0.05] sm:grid-cols-2">
          <Row
            icon={<Mail className="size-4" strokeWidth={1.75} />}
            label="Email address"
            value={email}
            copyable
          />
          <Row
            icon={<Phone className="size-4" strokeWidth={1.75} />}
            label="Phone number"
            value={phone}
            copyable
          />
          <Row
            icon={<Building2 className="size-4" strokeWidth={1.75} />}
            label="Organization"
            value={orgName}
          />
          <Row
            icon={<ShieldCheck className="size-4" strokeWidth={1.75} />}
            label="Role"
            value={roleLabel}
          />
          {location && (
            <Row
              icon={<MapPin className="size-4" strokeWidth={1.75} />}
              label="Location"
              value={location}
            />
          )}
        </dl>
      </section>
    </>
  );
}

// One detail line. The 1px grid gap above supplies the dividers, so each row is
// a plain cell rather than a bordered box that reads as an editable input.
function Row({
  icon,
  label,
  value,
  copyable = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  copyable?: boolean;
}) {
  return (
    <div className="flex items-center gap-3.5 bg-[#0D0C0B] px-6 py-4 sm:px-8">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-[#C9A24D]">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-[11.5px] font-medium text-white/45">{label}</dt>
        <dd
          className="truncate text-[13.5px] font-semibold text-white"
          title={value || undefined}
        >
          {value || (
            <span className="font-normal text-white/35">Not provided</span>
          )}
        </dd>
      </div>
      {copyable && value && <CopyButton value={value} label={label} />}
    </div>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  // Unavailable over plain HTTP; the value stays selectable regardless.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* no clipboard permission — nothing to fall back to here */
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
      title={copied ? "Copied" : "Copy"}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-white/35 transition-colors hover:bg-white/[0.07] hover:text-white cursor-pointer"
    >
      {copied ? (
        <Check className="size-4 text-[#22C55E]" strokeWidth={2} />
      ) : (
        <Copy className="size-4" strokeWidth={1.75} />
      )}
    </button>
  );
}

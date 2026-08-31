"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

export default function ProfileView({
  name, email, phone, role, location,
}: {
  name: string; email: string; phone: string; role: string; location: string;
}) {
  const router = useRouter();
  const initials =
    name.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "AD";

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="grid size-7 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
        >
          <ChevronLeft className="size-5" strokeWidth={1.75} />
        </button>
        <h1 className="font-[Canela,serif] text-[22px] font-bold leading-none text-white!">your profile</h1>
      </div>

      <section className="rounded-[22px] border border-[#C9A24D]/45 bg-[#0D0C0B] px-6 pb-8 pt-10 shadow-[0_0_26px_-8px_rgba(201,162,77,0.35)] sm:px-8">
        <div className="flex flex-col items-center">
          <span className="grid size-[86px] place-items-center rounded-full bg-[#161412] font-[Canela,serif] text-[26px] font-bold text-[#E5C158] ring-1 ring-[#C9A24D]/45">
            {initials}
          </span>
          <span className="-mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#86EFAC] px-2.5 py-1 text-[11px] font-bold text-[#14532D]">
            <span className="size-1.5 rounded-full bg-[#15803D]" /> Online
          </span>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="User name" value={name} />
          <Field label="Email address" value={email} />
          <Field label="Phone number" value={phone} />
          <Field label="Location" value={location} />
          <Field label="Role" value={role} />
        </div>
      </section>
    </div>
  );
}

// Read-only display field — profile edits live in admin settings.
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] font-semibold text-white/80">{label}</p>
      <div className="mt-2 truncate rounded-xl border border-white/[0.07] bg-[#131211] px-4 py-3 text-[12.5px] text-white/55">
        {value || "—"}
      </div>
    </div>
  );
}

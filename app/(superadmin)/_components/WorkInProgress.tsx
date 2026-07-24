import { Wrench } from "lucide-react";

// Placeholder shown to platform superadmins on pages that aren't built out for
// the platform-wide view yet. Org-admins see the real page instead.
export default function WorkInProgress({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="rounded-lg border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:px-6 sm:py-5">
        <h1 className="text-[28px] lg:text-[34px] font-extrabold tracking-tight text-[#111111] leading-none">
          {title}
        </h1>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-lg border border-[#E8EAED] bg-white px-6 py-20 text-center shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <div className="grid size-14 place-items-center rounded-2xl bg-[#EEF3FA] text-[#2B5D97]">
          <Wrench className="size-6" strokeWidth={1.75} />
        </div>
        <div className="max-w-md">
          <p className="text-[17px] font-bold text-[#111111]">We&apos;re still working on it</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
            {note ?? `The platform-wide ${title.toLowerCase()} view is coming soon.`}
          </p>
        </div>
      </div>
    </div>
  );
}

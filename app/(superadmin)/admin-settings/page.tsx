export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <h1 className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight">
        Settings
      </h1>
      <p className="text-sm text-[#6B7280] leading-relaxed">
        Platform configuration and admin preferences. Manage account details,
        notifications, and system-wide options here.
      </p>
    </div>
  );
}

export const dynamic = "force-dynamic";

export default function AdminDocumentsPage() {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <h1 className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight">
        Documents
      </h1>
      <p className="text-sm text-[#6B7280] leading-relaxed">
        Central library for designs, contracts, and project files across the platform.
        Upload, organize, and share documents from here.
      </p>
    </div>
  );
}

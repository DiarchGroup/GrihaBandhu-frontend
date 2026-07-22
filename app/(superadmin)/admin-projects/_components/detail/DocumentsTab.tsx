import { FileText, Download } from "lucide-react";
import type { Doc } from "./data";

export default function DocumentsTab({ documents }: { documents: Doc[] }) {
  return (
    <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
        <h2 className="text-[15px] font-bold text-[#111111]">Documents</h2>
      </header>
      <div className="grid grid-cols-1 gap-3 p-5 lg:grid-cols-2">
        {documents.map((doc, i) => (
          <DocCard key={i} doc={doc} />
        ))}
      </div>
    </section>
  );
}

function DocCard({ doc }: { doc: Doc }) {
  const tint = {
    red: "bg-[#FEF2F2] text-[#DC2626]",
    blue: "bg-[#EFF5FF] text-[#2563EB]",
    green: "bg-[#ECFDF5] text-[#059669]",
    amber: "bg-[#FFF7ED] text-[#D97706]",
  }[doc.tint];
  return (
    <div className="group flex items-center gap-3.5 rounded-lg border border-[#E8EAED] px-4 py-3 transition-colors hover:border-[#DCE1E8] hover:bg-[#FAFBFC]">
      <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${tint}`}>
        <FileText className="size-5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-[#111111] truncate">{doc.name}</p>
        <p className="mt-0.5 text-[12px] text-[#9CA3AF]">{doc.size} · {doc.date}</p>
      </div>
      <button
        type="button"
        aria-label={`Download ${doc.name}`}
        onClick={() => alert(`Download "${doc.name}" — wire this to your file storage.`)}
        className="grid size-8 shrink-0 place-items-center rounded-md text-[#9CA3AF] hover:bg-[#EFF2F7] hover:text-[#2E6BD6] transition-colors cursor-pointer"
      >
        <Download className="size-4" />
      </button>
    </div>
  );
}

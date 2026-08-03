import { FileText, Download } from "lucide-react";
import type { Doc } from "./data";

export default function DocumentsTab({ documents }: { documents: Doc[] }) {
  return (
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="text-[15px] font-medium text-[var(--lux-deep)]">Documents</h2>
      </header>
      <div className="grid grid-cols-1 gap-4 p-6 lg:grid-cols-2">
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

  // Convert standard tints to a more muted/minimal lux equivalent if possible,
  // or keep it subtle. Let's use a standard lux ivory background for minimalism.
  const luxTint = "bg-[var(--lux-ivory)] text-[var(--lux-moss)]";

  return (
    <div className="group flex items-center gap-4 rounded-[16px] border border-[var(--lux-line)] px-5 py-4 transition-colors hover:bg-[var(--lux-paper)]">
      <span className={`grid size-11 shrink-0 place-items-center rounded-[10px] ${luxTint}`}>
        <FileText className="size-5" strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium text-[var(--lux-deep)] truncate">{doc.name}</p>
        <p className="mt-1 text-[12px] text-[var(--lux-moss)] opacity-80">{doc.size} · {doc.date}</p>
      </div>
      <button
        type="button"
        aria-label={`Download ${doc.name}`}
        onClick={() => alert(`Download "${doc.name}" — wire this to your file storage.`)}
        className="grid size-9 shrink-0 place-items-center rounded-md text-[var(--lux-moss)] opacity-60 hover:bg-[var(--lux-line)] hover:opacity-100 transition-colors cursor-pointer"
      >
        <Download className="size-4" />
      </button>
    </div>
  );
}

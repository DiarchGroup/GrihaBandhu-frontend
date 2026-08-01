import { FileText, Download } from "lucide-react";
import type { Doc } from "./data";
import { TabSection } from "./shared";

export default function DocumentsTab({ documents }: { documents: Doc[] }) {
  return (
    <TabSection title="Documents" icon={<FileText className="size-4" strokeWidth={1.75} />}>
      <div className="grid grid-cols-1 gap-3 px-5 pb-5 lg:grid-cols-2">
        {documents.map((doc, i) => (
          <DocCard key={i} doc={doc} />
        ))}
      </div>
    </TabSection>
  );
}

function DocCard({ doc }: { doc: Doc }) {
  const tint = {
    red: "bg-[#F04438]/12 text-[#F87171]",
    blue: "bg-[#3B82F6]/12 text-[#60A5FA]",
    green: "bg-[#22C55E]/12 text-[#4ADE80]",
    amber: "bg-[#C9A24D]/12 text-[#E5C158]",
  }[doc.tint];
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-white/[0.07] bg-[#131211] px-4 py-3 transition-colors hover:border-[#C9A24D]/35 hover:bg-[#171615]">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tint}`}>
        <FileText className="size-5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-bold text-white">{doc.name}</p>
        <p className="mt-0.5 text-[11.5px] text-white/45">{doc.size} · {doc.date}</p>
      </div>
      <button
        type="button"
        aria-label={`Download ${doc.name}`}
        onClick={() => alert(`Download "${doc.name}" — wire this to your file storage.`)}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.06] hover:text-[#C9A24D] cursor-pointer"
      >
        <Download className="size-4" />
      </button>
    </div>
  );
}

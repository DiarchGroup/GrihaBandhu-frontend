"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Pencil, Trash2, ChevronRight, ChevronLeft, Building2, MapPin, X,
  Eye, Home, CalendarDays, CircleDollarSign,
} from "lucide-react";
import { setFiles } from "@/lib/document-files-store";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import DateField from "@/components/ui/date-field";
import {
  StatusBadge as ProjectStatusBadge, HeroStat, HeroProgressCard, GoldButton,
} from "../../orgadmin-projects/_components/detail/shared";
import {
  rollup, approvedPercent, formatSize, formatDate, inr,
  CATEGORIES, STATUS_META,
  type DocumentProject, type DocFile, type DocCategory, type DocStatus,
} from "./documents-data";
import { isDemoProject } from "@/lib/demo";
import DemoProjectTag from "@/components/dashboard/DemoProjectTag";

export default function ProjectDocumentsView({ project }: { project: DocumentProject }) {
  const router = useRouter();
  const [editing, setEditing] = useState<DocFile | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<DocFile | null>(null);
  const [confirmProjectDelete, setConfirmProjectDelete] = useState(false);

  const isDemo = isDemoProject(project.id, project as any) || ((project as any).projectType ?? "").toString().toUpperCase() === "DEMO";

  const r = rollup(project.files);
  const pct = approvedPercent(project);

  const handleSave = (data: DocFile) => {
    const list = project.files;
    const exists = list.some((f) => f.id === data.id);
    const next = exists ? list.map((f) => (f.id === data.id ? data : f)) : [...list, data];
    setFiles(project.id, next);
    setEditing(null);
    setAddOpen(false);
  };

  const handleDelete = (id: string) => {
    setFiles(project.id, project.files.filter((f) => f.id !== id));
    setDeleting(null);
  };

  return (
    <section className="flex flex-1 flex-col gap-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => router.push("/orgadmin-documents")}
          className="inline-flex items-center gap-1.5 font-medium text-[#C9A24D] transition-colors hover:text-[#E5C158] cursor-pointer"
        >
          <ChevronLeft className="size-3.5" /> Document
        </button>
        <ChevronRight className="size-3.5 text-white/30" />
        <span className="truncate font-medium text-white/70">{project.name}</span>
      </nav>

      {/* Hero — mirrors the project detail header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate font-[Canela,serif] text-[24px] font-bold leading-none tracking-tight text-white! lg:text-[28px]">
                {project.name}
              </h1>
              {isDemo && <DemoProjectTag />}
              <ProjectStatusBadge status={project.status} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} /> {project.organization}
              </span>
              {project.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-[#C9A24D]" strokeWidth={1.75} /> {project.location}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmProjectDelete(true)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[#F04438]/40 bg-[#F04438]/10 px-4 text-[12.5px] font-bold text-[#F04438] transition-colors hover:bg-[#F04438]/20 cursor-pointer"
          >
            <Trash2 className="size-4" /> Delete project
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={project.progress} note="On Schedule" />
          <HeroStat label="Days on site" value={String(project.daysOnSite)} icon={<Home className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Days left" value={String(project.daysLeft)} icon={<CalendarDays className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Amount paid" value={inr(project.amountPaid)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Total budget" value={inr(project.totalBudget)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
        </div>
      </div>

      {/* Project documentation — sub-header, add action, and the rollup strip */}
      <section className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-5 py-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-[Canela,serif] text-[17px] font-bold text-white!">Project documentation</h2>
            <p className="mt-1 text-[12.5px] text-white/50">Manage designs, contract, and files for this project</p>
          </div>
          <GoldButton onClick={() => { setEditing(null); setAddOpen(true); }}>
            <Plus className="size-3.5" strokeWidth={2.5} /> Add documents
          </GoldButton>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MiniStat tone="plain" label="Total documents" value={String(r.total)} sub={`${pct}% approved`} image="/admin/doc-total.webp" />
          <MiniStat tone="green" label="Approved" value={String(r.approved)} sub={share(r.approved, r.total)} image="/admin/doc-approved.webp" />
          <MiniStat tone="amber" label="Pending reviews" value={String(r.pending)} sub={share(r.pending, r.total)} image="/admin/doc-pending.webp" />
          <MiniStat tone="red" label="Rejected" value={String(r.rejected)} sub={share(r.rejected, r.total)} image="/admin/doc-rejected.webp" />
        </div>
      </section>

      {/* Documents table */}
      <div className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Documents</h2>
        </header>
        {/* Height follows the data, capped so long document sets scroll
            internally instead of stretching the page. */}
        <div className="no-scrollbar max-h-[520px] overflow-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Name</Th>
                <Th>Category</Th>
                <Th>Size</Th>
                <Th>Uploaded on</Th>
                <Th>Status</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {project.files.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-sm text-white/45">No documents yet.</td></tr>
              ) : (
                project.files.map((f, i) => {
                  // Zebra stripe on cells: border-separate won't paint a <tr> background.
                  const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
                  return (
                    <tr key={f.id} className="group text-[12.5px]">
                      <Td className={`${cell} pl-5`}>
                        <span className="font-medium text-white">{f.name}</span>
                      </Td>
                      <Td className={`${cell} text-white/70`}>{f.category}</Td>
                      <Td className={`${cell} text-white/70`}>{formatSize(f.sizeKb)}</Td>
                      <Td className={`${cell} whitespace-nowrap text-white/70`}>{formatDate(f.uploadedAt)}</Td>
                      <Td className={cell}><StatusBadge status={f.status} /></Td>
                      <Td className={`${cell} pr-5`}>
                        <span className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            aria-label={`Download ${f.name}`}
                            title="Download"
                            className="p-1 text-[#C77DFF] transition-colors hover:text-[#E0AAFF] cursor-pointer"
                          >
                            <Eye className="size-4" strokeWidth={2.25} />
                          </button>
                          <button
                            type="button"
                            onClick={() => { setAddOpen(false); setEditing(f); }}
                            aria-label={`Edit ${f.name}`}
                            title="Edit"
                            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(f)}
                            aria-label={`Delete ${f.name}`}
                            title="Delete"
                            className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </span>
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(addOpen || editing) && (
        <DocumentModal
          projectId={project.id}
          file={editing}
          count={project.files.length}
          onClose={() => { setAddOpen(false); setEditing(null); }}
          onSave={handleSave}
        />
      )}

      {deleting && (
        <ConfirmDelete
          file={deleting}
          onCancel={() => setDeleting(null)}
          onConfirm={() => handleDelete(deleting.id)}
        />
      )}

      {confirmProjectDelete && (
        <ConfirmDeleteModal
          eyebrow="Delete project"
          body={<><span className="font-medium text-white/85">{project.name}</span> and its documents will be removed. This can&apos;t be undone.</>}
          onCancel={() => setConfirmProjectDelete(false)}
          onConfirm={() => {
            // No project-delete endpoint is wired for the documents view yet;
            // clearing the file set is the only local effect available.
            setFiles(project.id, []);
            setConfirmProjectDelete(false);
            router.push("/orgadmin-documents");
          }}
        />
      )}
    </section>
  );
}

/* ---------- Add / edit document modal ---------- */

const STATUS_OPTIONS: DocStatus[] = ["approved", "pending", "rejected"];

function DocumentModal({
  projectId, file, count, onClose, onSave,
}: {
  projectId: string;
  file: DocFile | null;
  count: number;
  onClose: () => void;
  onSave: (data: DocFile) => void;
}) {
  const editing = !!file;
  const [name, setName] = useState(file?.name ?? "");
  const [category, setCategory] = useState<DocCategory>(file?.category ?? "Drawings");
  const [sizeMb, setSizeMb] = useState(file ? (file.sizeKb / 1024).toFixed(2) : "");
  const [uploadedAt, setUploadedAt] = useState(file?.uploadedAt ?? "");
  const [status, setStatus] = useState<DocStatus>(file?.status ?? "pending");
  const [uploadedBy, setUploadedBy] = useState(file?.uploadedBy ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const mb = Number(sizeMb);
    if (!name.trim()) return setError("Give the document a name.");
    if (!uploadedAt) return setError("Pick an upload date.");
    if (!mb || mb <= 0) return setError("Enter a valid file size.");
    onSave({
      id: file?.id ?? `${projectId}-new-${count}-${name.trim().toLowerCase().replace(/\s+/g, "-")}`,
      name: name.trim(),
      category,
      sizeKb: Math.round(mb * 1024),
      uploadedAt,
      status,
      uploadedBy: uploadedBy.trim() || "You",
    });
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit document" : "Add document"}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-[440px] rounded-2xl border border-white/[0.09] bg-[#141312] p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)] animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-[Canela,serif] text-[16px] font-bold text-white!">{editing ? "Edit document" : "Add document"}</h3>
            <p className="mt-1 text-[12.5px] text-white/50">Documents are stored locally for now.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <ModalField label="Document name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Structural Drawing.dwg"
              className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
            />
          </ModalField>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocCategory)}
                className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10 cursor-pointer"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </ModalField>
            <ModalField label="Size (MB)">
              <input
                type="number"
                min="0"
                step="0.01"
                value={sizeMb}
                onChange={(e) => setSizeMb(e.target.value)}
                placeholder="0.00"
                className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
              />
            </ModalField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Upload date">
              <DateField
                value={uploadedAt}
                onChange={setUploadedAt}
                size="lg"
                ariaLabel="Upload date"
              />
            </ModalField>
            <ModalField label="Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocStatus)}
                className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10 cursor-pointer"
              >
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </select>
            </ModalField>
          </div>

          <ModalField label="Uploaded by">
            <input
              value={uploadedBy}
              onChange={(e) => setUploadedBy(e.target.value)}
              placeholder="e.g. Arun Kumar"
              className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
            />
          </ModalField>

          {error && <p className="text-[13px] font-medium text-[#F04438]">{error}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full border border-white/[0.09] px-5 text-[13px] font-semibold text-white/75 transition-colors hover:bg-white/[0.05] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-10 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-5 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 cursor-pointer"
          >
            {editing ? "Save changes" : "Add document"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ConfirmDelete({
  file, onCancel, onConfirm,
}: {
  file: DocFile; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <ConfirmDeleteModal
      eyebrow="Delete document"
      title="Sure you want to delete this document?"
      body={<><span className="font-medium text-white/85">{file.name}</span> will be removed. This can&apos;t be undone.</>}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function ModalField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-semibold text-white/55">{label}</span>
      {children}
    </label>
  );
}

/* ---------- Small presentational pieces ---------- */

const TONES = {
  plain: "text-white", green: "text-[#22C55E]", amber: "text-[#F0B429]", red: "text-[#F04438]",
} as const;

// Share of the project's documents, matching the list page's sub-labels.
function share(n: number, total: number): string {
  return total ? `${((n / total) * 100).toFixed(2)}% of total` : "—";
}

function MiniStat({
  tone, label, value, sub, image,
}: {
  tone: keyof typeof TONES; label: string; value: string; sub: string; image: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] p-3.5 sm:px-4 sm:py-4">
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] sm:text-[12px] text-white/60 leading-tight">{label}</p>
        <p className={`mt-1.5 font-[Canela,serif] text-[18px] sm:text-[22px] md:text-[26px] font-bold leading-tight tabular-nums ${TONES[tone]}`}>{value}</p>
        <p className="mt-1.5 text-[10.5px] sm:text-[11px] text-white/40 leading-tight">{sub}</p>
      </div>
      <img
        src={image}
        alt=""
        aria-hidden
        className="pointer-events-none hidden sm:block max-h-[92px] w-auto max-w-[45%] shrink-0 select-none object-contain"
      />
    </div>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-5 align-middle ${className}`}>{children}</td>;
}

const DARK_STATUS: Record<DocStatus, string> = {
  approved: "text-[#22C55E]",
  pending: "text-[#F0B429]",
  rejected: "text-[#F04438]",
};

function StatusBadge({ status }: { status: DocStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${DARK_STATUS[status]}`}>
      <span className="size-1 shrink-0 rounded-full bg-current" />
      {STATUS_META[status].label}
    </span>
  );
}

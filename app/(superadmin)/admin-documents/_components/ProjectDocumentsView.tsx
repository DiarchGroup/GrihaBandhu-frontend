"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Pencil, Trash2, ChevronRight, Building2, MapPin, X, FileText, Download,
} from "lucide-react";
import { setFiles } from "@/lib/document-files-store";
import { StatusBadge as ProjectStatusBadge, HeroStat, HeroProgressCard } from "../../admin-projects/_components/detail/shared";
import {
  rollup, approvedPercent, formatSize, formatDate, inr,
  CATEGORIES, CATEGORY_TINT, STATUS_META,
  type DocumentProject, type DocFile, type DocCategory, type DocStatus,
} from "./documents-data";

export default function ProjectDocumentsView({ project }: { project: DocumentProject }) {
  const router = useRouter();
  const [editing, setEditing] = useState<DocFile | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<DocFile | null>(null);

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
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px]">
        <button
          type="button"
          onClick={() => router.push("/admin-documents")}
          className="font-medium text-[#9CA3AF] hover:text-[#374151] transition-colors cursor-pointer"
        >
          Documents
        </button>
        <ChevronRight className="size-4 text-[#C7CBD1]" />
        <span className="font-bold text-[#111111] truncate">{project.name}</span>
      </nav>

      {/* Hero — mirrors the project detail header */}
      <div className="rounded-xl border border-[#E8EAED] bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight truncate">{project.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5"><Building2 className="size-4 text-[#2E6BD6]" strokeWidth={1.75} /> {project.organization}</span>
              {project.location && <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-[#2E6BD6]" strokeWidth={1.75} /> {project.location}</span>}
            </div>
          </div>
          <ProjectStatusBadge status={project.status} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={project.progress} note="On schedule" />
          <HeroStat label="Days on Site" value={String(project.daysOnSite)} unit="days" />
          <HeroStat label="Days Left" value={String(project.daysLeft)} unit="days" accent />
          <HeroStat label="Amount Paid" value={inr(project.amountPaid)} />
          <HeroStat label="Total Budget" value={inr(project.totalBudget)} />
        </div>
      </div>

      {/* Documents sub-header + add action */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[17px] font-extrabold tracking-tight text-[#111111]">Project Documents</h2>
          <p className="text-[13px] text-[#6B7280]">Manage designs, contracts, and files for this project</p>
        </div>
        <button
          type="button"
          onClick={() => { setEditing(null); setAddOpen(true); }}
          className="inline-flex h-10 items-center gap-1.5 self-start rounded-lg bg-[#2B5D97] px-4 text-[13px] font-semibold text-white hover:bg-[#254F81] cursor-pointer transition-colors sm:self-auto"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Add Document
        </button>
      </div>

      {/* Rollup strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat tone="slate" label="Total" value={String(r.total)} sub={`${pct}% approved`} />
        <MiniStat tone="green" label="Approved" value={String(r.approved)} sub="Signed off" />
        <MiniStat tone="amber" label="Pending" value={String(r.pending)} sub="Awaiting review" />
        <MiniStat tone="red" label="Rejected" value={String(r.rejected)} sub={r.rejected ? "Needs attention" : "None"} />
      </div>

      {/* Documents table */}
      <div className="rounded-xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
          <h2 className="text-[15px] font-bold text-[#111111]">Documents</h2>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="text-[12px] font-semibold uppercase tracking-wide text-[#9CA3AF] border-b border-[#F0F1F3]">
                <th className="px-5 py-3">Name</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Size</th>
                <th className="px-3 py-3">Uploaded</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2F4]">
              {project.files.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-sm text-[#9CA3AF]">No documents yet.</td></tr>
              ) : (
                project.files.map((f) => (
                  <tr key={f.id} className="text-[13px] hover:bg-[#FAFBFC] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`grid size-9 shrink-0 place-items-center rounded-md ${CATEGORY_TINT[f.category]}`}>
                          <FileText className="size-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111111] truncate">{f.name}</p>
                          <p className="text-[11px] text-[#9CA3AF]">by {f.uploadedBy}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4 text-[#374151]">{f.category}</td>
                    <td className="px-3 py-4 text-[#6B7280]">{formatSize(f.sizeKb)}</td>
                    <td className="px-3 py-4 text-[#6B7280] whitespace-nowrap">{formatDate(f.uploadedAt)}</td>
                    <td className="px-3 py-4"><StatusBadge status={f.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Download ${f.name}`}
                          className="grid size-7 place-items-center rounded-md text-[#6B7280] hover:bg-[#F0F1F3] hover:text-[#374151] cursor-pointer transition-colors"
                        >
                          <Download className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => { setAddOpen(false); setEditing(f); }}
                          aria-label={`Edit ${f.name}`}
                          className="grid size-7 place-items-center rounded-md text-[#2B5D97] hover:bg-[#EEF3FA] cursor-pointer transition-colors"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(f)}
                          aria-label={`Delete ${f.name}`}
                          className="grid size-7 place-items-center rounded-md text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer transition-colors"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit document" : "Add document"}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[#111111]">{editing ? "Edit document" : "Add document"}</h3>
            <p className="mt-1 text-[13px] text-[#6B7280]">Documents are stored locally for now.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-md text-[#9CA3AF] hover:bg-[#F0F1F3] hover:text-[#374151] cursor-pointer transition-colors"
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
              className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
            />
          </ModalField>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocCategory)}
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10 cursor-pointer"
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
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
              />
            </ModalField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Upload date">
              <input
                type="date"
                value={uploadedAt}
                onChange={(e) => setUploadedAt(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
              />
            </ModalField>
            <ModalField label="Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocStatus)}
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10 cursor-pointer"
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
              className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
            />
          </ModalField>

          {error && <p className="text-[13px] font-medium text-[#DC2626]">{error}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#E8EAED] bg-white px-4 text-[13px] font-semibold text-[#374151] hover:bg-[#F9FAFB] cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#2B5D97] px-5 text-[13px] font-semibold text-white hover:bg-[#254F81] cursor-pointer transition-colors"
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
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      role="alertdialog"
      aria-modal="true"
      aria-label="Confirm delete document"
    >
      <div className="w-full max-w-[380px] rounded-xl bg-white p-6 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5">
        <h3 className="text-[15px] font-semibold text-[#111111]">Delete this document?</h3>
        <p className="mt-1.5 text-[13px] text-[#6B7280] leading-relaxed">
          <span className="font-medium text-[#374151]">{file.name}</span> will be removed. This can&apos;t be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-lg border border-[#E8EAED] bg-white px-4 text-[13px] font-semibold text-[#374151] hover:bg-[#F9FAFB] cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-[13px] font-semibold text-white hover:bg-[#B91C1C] cursor-pointer transition-colors"
          >
            <Trash2 className="size-4" /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-semibold text-[#6B7280]">{label}</span>
      {children}
    </label>
  );
}

/* ---------- Small presentational pieces ---------- */

const TONES = {
  slate: "text-[#111111]", green: "text-[#059669]", amber: "text-[#B45309]", red: "text-[#DC2626]",
} as const;

function MiniStat({
  tone, label, value, sub,
}: {
  tone: keyof typeof TONES; label: string; value: string; sub: string;
}) {
  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">{label}</p>
      <p className={`mt-1 text-[20px] font-extrabold tracking-tight tabular-nums ${TONES[tone]}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-[#6B7280]">{sub}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: DocStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${m.cls}`}>
      {m.label}
    </span>
  );
}

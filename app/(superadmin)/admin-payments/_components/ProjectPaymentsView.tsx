"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Pencil, Trash2, ChevronRight, Building2, MapPin, X,
} from "lucide-react";
import { setInstallments } from "@/lib/payment-installments-store";
import { StatusBadge as ProjectStatusBadge, HeroStat, HeroProgressCard } from "../../admin-projects/_components/detail/shared";
import {
  rollup, collectedFor, progressPercent, inr, formatDate,
  STATUS_META, type PaymentProject, type Installment, type InstallmentStatus,
} from "./payments-data";

export default function ProjectPaymentsView({ project }: { project: PaymentProject }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Installment | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<Installment | null>(null);

  const r = rollup(project.installments);
  const collected = collectedFor(project);
  const pct = progressPercent(project);

  const handleSave = (data: Installment) => {
    const list = project.installments;
    const exists = list.some((i) => i.id === data.id);
    const next = exists ? list.map((i) => (i.id === data.id ? data : i)) : [...list, data];
    setInstallments(project.id, next);
    setEditing(null);
    setAddOpen(false);
  };

  const handleDelete = (id: string) => {
    setInstallments(project.id, project.installments.filter((i) => i.id !== id));
    setDeleting(null);
  };

  return (
    <section className="flex flex-1 flex-col gap-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px]">
        <button
          type="button"
          onClick={() => router.push("/admin-payments")}
          className="font-medium text-[#9CA3AF] hover:text-[#374151] transition-colors cursor-pointer"
        >
          Payments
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

      {/* Payments sub-header + add action */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E8EAED] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(17,17,17,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[17px] font-extrabold tracking-tight text-[#111111]">Project Payments</h2>
          <p className="text-[13px] text-[#6B7280]">Manage payments and installments for this project</p>
        </div>
        <button
          type="button"
          onClick={() => { setEditing(null); setAddOpen(true); }}
          className="inline-flex h-10 items-center gap-1.5 self-start rounded-lg bg-[#2B5D97] px-4 text-[13px] font-semibold text-white hover:bg-[#254F81] cursor-pointer transition-colors sm:self-auto"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Add Installment
        </button>
      </div>

      {/* Installment rollup strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat tone="green" label="Collected" value={inr(collected)} sub={`${pct}% of total budget`} />
        <MiniStat tone="amber" label="Due Now" value={inr(r.dueNow)} sub={`${r.dueCount} installment${r.dueCount === 1 ? "" : "s"}`} />
        <MiniStat tone="blue" label="Upcoming" value={inr(r.upcoming)} sub={`${r.upcomingCount} installment${r.upcomingCount === 1 ? "" : "s"}`} />
        <MiniStat tone="red" label="Overdue" value={inr(r.overdue)} sub={r.overdueCount ? `${r.overdueCount} installment${r.overdueCount === 1 ? "" : "s"}` : "No overdue"} />
      </div>

      {/* Installments table */}
      <div className="rounded-xl border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
        <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
          <h2 className="text-[15px] font-bold text-[#111111]">Installments</h2>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="text-[12px] font-semibold uppercase tracking-wide text-[#9CA3AF] border-b border-[#F0F1F3]">
                <th className="px-5 py-3 w-10">#</th>
                <th className="px-3 py-3">Installment</th>
                <th className="px-3 py-3">Due Date</th>
                <th className="px-3 py-3">Amount</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Paid Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F2F4]">
              {project.installments.length === 0 ? (
                <tr><td colSpan={7} className="py-12 text-center text-sm text-[#9CA3AF]">No installments yet.</td></tr>
              ) : (
                project.installments.map((it, i) => (
                  <tr key={it.id} className="text-[13px] hover:bg-[#FAFBFC] transition-colors">
                    <td className="px-5 py-4 text-[#9CA3AF] tabular-nums">{i + 1}</td>
                    <td className="px-3 py-4 font-semibold text-[#111111]">{it.title}</td>
                    <td className="px-3 py-4 text-[#6B7280] whitespace-nowrap">{formatDate(it.dueDate)}</td>
                    <td className="px-3 py-4 font-semibold text-[#111111]">{inr(it.amount)}</td>
                    <td className="px-3 py-4"><StatusBadge status={it.status} /></td>
                    <td className="px-3 py-4 text-[#6B7280] whitespace-nowrap">{it.paidDate ? formatDate(it.paidDate) : "–"}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => { setAddOpen(false); setEditing(it); }}
                          aria-label={`Edit ${it.title}`}
                          className="grid size-7 place-items-center rounded-md text-[#2B5D97] hover:bg-[#EEF3FA] cursor-pointer transition-colors"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(it)}
                          aria-label={`Delete ${it.title}`}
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
        <InstallmentModal
          projectId={project.id}
          installment={editing}
          count={project.installments.length}
          onClose={() => { setAddOpen(false); setEditing(null); }}
          onSave={handleSave}
        />
      )}

      {deleting && (
        <ConfirmDelete
          installment={deleting}
          onCancel={() => setDeleting(null)}
          onConfirm={() => handleDelete(deleting.id)}
        />
      )}
    </section>
  );
}

/* ---------- Add / edit installment modal ---------- */

const STATUS_OPTIONS: InstallmentStatus[] = ["paid", "due", "upcoming", "overdue"];

function InstallmentModal({
  projectId, installment, count, onClose, onSave,
}: {
  projectId: string;
  installment: Installment | null;
  count: number;
  onClose: () => void;
  onSave: (data: Installment) => void;
}) {
  const editing = !!installment;
  const [title, setTitle] = useState(installment?.title ?? "");
  const [dueDate, setDueDate] = useState(installment?.dueDate ?? "");
  const [amount, setAmount] = useState(installment ? String(installment.amount) : "");
  const [status, setStatus] = useState<InstallmentStatus>(installment?.status ?? "upcoming");
  const [paidDate, setPaidDate] = useState(installment?.paidDate ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!title.trim()) return setError("Give the installment a name.");
    if (!dueDate) return setError("Pick a due date.");
    if (!amt || amt <= 0) return setError("Enter a valid amount.");
    onSave({
      id: installment?.id ?? `${projectId}-new-${count}-${title.trim().toLowerCase().replace(/\s+/g, "-")}`,
      title: title.trim(),
      dueDate,
      amount: amt,
      status,
      paidDate: status === "paid" ? (paidDate || dueDate) : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit installment" : "Add installment"}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-[440px] rounded-xl bg-white p-6 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[#111111]">{editing ? "Edit installment" : "Add installment"}</h3>
            <p className="mt-1 text-[13px] text-[#6B7280]">Payments are stored locally for now.</p>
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
          <ModalField label="Installment name">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Foundation Complete"
              className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
            />
          </ModalField>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Due date">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
              />
            </ModalField>
            <ModalField label="Amount (₹)">
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3.5 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
              />
            </ModalField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InstallmentStatus)}
                className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10 cursor-pointer"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{STATUS_META[s].label}</option>
                ))}
              </select>
            </ModalField>
            {status === "paid" && (
              <ModalField label="Paid date">
                <input
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#E8EAED] bg-white px-3 text-[13px] text-[#111111] outline-none focus:border-[#2B5D97] focus:ring-4 focus:ring-[#2B5D97]/10"
                />
              </ModalField>
            )}
          </div>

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
            {editing ? "Save changes" : "Add installment"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ConfirmDelete({
  installment, onCancel, onConfirm,
}: {
  installment: Installment; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      role="alertdialog"
      aria-modal="true"
      aria-label="Confirm delete installment"
    >
      <div className="w-full max-w-[380px] rounded-xl bg-white p-6 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.35)] ring-1 ring-black/5">
        <h3 className="text-[15px] font-semibold text-[#111111]">Delete this installment?</h3>
        <p className="mt-1.5 text-[13px] text-[#6B7280] leading-relaxed">
          <span className="font-medium text-[#374151]">{installment.title}</span> will be removed. This can&apos;t be undone.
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
  blue: "text-[#2563EB]", amber: "text-[#B45309]", green: "text-[#059669]", red: "text-[#DC2626]",
} as const;

function MiniStat({
  tone, label, value, sub,
}: {
  tone: keyof typeof TONES; label: string; value: string; sub: string;
}) {
  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">{label}</p>
      <p className={`mt-1 text-[15px] font-extrabold tracking-tight tabular-nums ${TONES[tone]}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-[#6B7280]">{sub}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: InstallmentStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${m.cls}`}>
      {m.label}
    </span>
  );
}

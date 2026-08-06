"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Pencil, Trash2, ChevronRight, ChevronLeft, Building2, MapPin, X,
  Eye, Home, CalendarDays, CircleDollarSign,
} from "lucide-react";
import { setInstallments } from "@/lib/payment-installments-store";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  StatusBadge as ProjectStatusBadge, HeroStat, HeroProgressCard, GoldButton,
} from "../../admin-projects/_components/detail/shared";
import {
  rollup, collectedFor, progressPercent, inr, formatDate,
  STATUS_META, type PaymentProject, type Installment, type InstallmentStatus,
} from "./payments-data";

export default function ProjectPaymentsView({ project }: { project: PaymentProject }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Installment | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<Installment | null>(null);
  const [confirmProjectDelete, setConfirmProjectDelete] = useState(false);

  const r = rollup(project.installments);
  const collected = collectedFor(project);
  const pct = progressPercent(project);
  const plural = (n: number) => `${n} installment${n === 1 ? "" : "s"}`;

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
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => router.push("/admin-payments")}
          className="inline-flex items-center gap-1.5 font-medium text-[#C9A24D] transition-colors hover:text-[#E5C158] cursor-pointer"
        >
          <ChevronLeft className="size-3.5" /> Payment
        </button>
        <ChevronRight className="size-3.5 text-white/30" />
        <span className="truncate font-medium text-white/70">{project.name}</span>
      </nav>

      {/* Hero — mirrors the project detail header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate font-[Canela,serif] text-[24px] font-bold leading-none tracking-tight text-white! lg:text-[28px]">
              {project.name}
            </h1>
            <ProjectStatusBadge status={project.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-white/60">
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

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <HeroProgressCard percent={project.progress} note="On Schedule" />
          <HeroStat label="Days on site" value={String(project.daysOnSite)} icon={<Home className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Days left" value={String(project.daysLeft)} icon={<CalendarDays className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Amount paid" value={inr(project.amountPaid)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
          <HeroStat label="Total budget" value={inr(project.totalBudget)} icon={<CircleDollarSign className="size-4" strokeWidth={1.75} />} />
        </div>
      </div>

      {/* Payments sub-header, add action, and the rollup strip */}
      <section className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-5 py-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-[Canela,serif] text-[17px] font-bold text-white!">Project payments</h2>
            <p className="mt-1 text-[12.5px] text-white/50">Manage payments and installments for this project</p>
          </div>
          <GoldButton onClick={() => { setEditing(null); setAddOpen(true); }}>
            <Plus className="size-3.5" strokeWidth={2.5} /> Add installment
          </GoldButton>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MiniStat tone="plain" label="Total collected" value={inr(collected)} sub={`${pct}% of total budget`} image="/admin/payment-invoice-clock.webp" />
          <MiniStat tone="amber" label="Due now" value={inr(r.dueNow)} sub={plural(r.dueCount)} image="/admin/payment-wallet-cards.webp" />
          <MiniStat tone="green" label="Upcoming" value={inr(r.upcoming)} sub={plural(r.upcomingCount)} image="/admin/payment-wallet-cash.webp" />
          <MiniStat tone="red" label="Overdue" value={inr(r.overdue)} sub={r.overdueCount ? plural(r.overdueCount) : "No overdue"} image="/admin/payment-wallet-alert.webp" />
        </div>
      </section>

      {/* Installments table */}
      <div className="rounded-2xl border border-[#C9A24D]/50 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-4px_rgba(201,162,77,0.25)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Installments</h2>
        </header>
        {/* Height follows the data, capped so long schedules scroll internally. */}
        <div className="no-scrollbar max-h-[520px] overflow-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Installments</Th>
                <Th>Due date</Th>
                <Th>Amount</Th>
                <Th>Paid date</Th>
                <Th>Status</Th>
                <Th className="rounded-r-xl pr-5 text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {project.installments.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-sm text-white/45">No installments yet.</td></tr>
              ) : (
                project.installments.map((it, i) => {
                  // Zebra stripe on cells: border-separate won't paint a <tr> background.
                  const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
                  return (
                    <tr key={it.id} className="group text-[12.5px]">
                      <Td className={`${cell} pl-5`}>
                        <span className="font-medium text-white">{it.title}</span>
                      </Td>
                      <Td className={`${cell} whitespace-nowrap text-white/70`}>{formatDate(it.dueDate)}</Td>
                      <Td className={`${cell} font-semibold text-white/85`}>{inr(it.amount)}</Td>
                      <Td className={`${cell} whitespace-nowrap text-white/70`}>{it.paidDate ? formatDate(it.paidDate) : "–"}</Td>
                      <Td className={cell}><StatusBadge status={it.status} /></Td>
                      <Td className={`${cell} pr-5`}>
                        <span className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => { setAddOpen(false); setEditing(it); }}
                            aria-label={`View ${it.title}`}
                            title="View"
                            className="p-1 text-[#C77DFF] transition-colors hover:text-[#E0AAFF] cursor-pointer"
                          >
                            <Eye className="size-4" strokeWidth={2.25} />
                          </button>
                          <button
                            type="button"
                            onClick={() => { setAddOpen(false); setEditing(it); }}
                            aria-label={`Edit ${it.title}`}
                            title="Edit"
                            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(it)}
                            aria-label={`Delete ${it.title}`}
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

      {/* Delete project — bottom-right, as in the design */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setConfirmProjectDelete(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#F04438]/40 bg-[#F04438]/10 px-4 text-[12.5px] font-bold text-[#F04438] transition-colors hover:bg-[#F04438]/20 cursor-pointer"
        >
          <Trash2 className="size-4" /> Delete project
        </button>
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

      {confirmProjectDelete && (
        <ConfirmDeleteModal
          eyebrow="Delete project"
          body={<><span className="font-medium text-white/85">{project.name}</span> and its payment schedule will be removed. This can&apos;t be undone.</>}
          onCancel={() => setConfirmProjectDelete(false)}
          onConfirm={() => {
            // No project-delete endpoint is wired for the payments view yet;
            // clearing the schedule is the only local effect available.
            setInstallments(project.id, []);
            setConfirmProjectDelete(false);
            router.push("/admin-payments");
          }}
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
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 animate-[fadeIn_0.12s_ease-out]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit installment" : "Add installment"}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-[440px] rounded-2xl border border-white/[0.09] bg-[#141312] p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)] animate-[popIn_0.14s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-[Canela,serif] text-[16px] font-bold text-white!">{editing ? "Edit installment" : "Add installment"}</h3>
            <p className="mt-1 text-[12.5px] text-white/50">Payments are stored locally for now.</p>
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
          <ModalField label="Installment name">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Foundation Complete"
              className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
            />
          </ModalField>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Due date">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
              />
            </ModalField>
            <ModalField label="Amount (₹)">
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
              />
            </ModalField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ModalField label="Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InstallmentStatus)}
                className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10 cursor-pointer"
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
                  className="h-11 w-full rounded-lg border border-white/[0.09] bg-[#1A1918] px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/60 focus:ring-4 focus:ring-[#C9A24D]/10"
                />
              </ModalField>
            )}
          </div>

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
    <ConfirmDeleteModal
      eyebrow="Delete installment"
      title="Sure you want to delete this installment?"
      body={<><span className="font-medium text-white/85">{installment.title}</span> will be removed. This can&apos;t be undone.</>}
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
  plain: "text-white", amber: "text-[#F0B429]", green: "text-[#22C55E]", red: "text-[#F04438]",
} as const;

function MiniStat({
  tone, label, value, sub, image,
}: {
  tone: keyof typeof TONES; label: string; value: string; sub: string; image: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-4 py-4">
      <div className="min-w-0">
        <p className="text-[12px] text-white/60">{label}</p>
        <p className={`mt-1.5 truncate text-[24px] font-bold leading-none tabular-nums ${TONES[tone]}`}>{value}</p>
        <p className="mt-2 text-[11px] text-white/40">{sub}</p>
      </div>
      <img
        src={image}
        alt=""
        aria-hidden
        className="pointer-events-none max-h-[88px] w-auto max-w-[45%] shrink-0 select-none object-contain"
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

const DARK_STATUS: Record<InstallmentStatus, string> = {
  paid: "text-[#22C55E]",
  due: "text-[#F04438]",
  upcoming: "text-[#F0B429]",
  overdue: "text-[#F04438]",
};

function StatusBadge({ status }: { status: InstallmentStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${DARK_STATUS[status]}`}>
      <span className="size-1 shrink-0 rounded-full bg-current" />
      {STATUS_META[status].label}
    </span>
  );
}

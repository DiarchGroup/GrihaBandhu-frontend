"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, RotateCcw, Loader2, X, Eye, Pencil, Trash2, Plus,
} from "lucide-react";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  fetchSupplier, fetchSuppliers, createSupplier, updateSupplier, deleteSupplier,
  diffSupplier, rollup,
  type SupplierPayload, type SupplierRow,
} from "./suppliers-data";
import SupplierDetailModal from "./SupplierDetailModal";
import SupplierFormModal from "./SupplierFormModal";
import { PAGE_SIZE, Pager, StatCard, Td, Th, cellClass } from "./table-parts";

export default function SuppliersView({ tabBar }: { tabBar?: React.ReactNode }) {
  const [rows, setRows] = useState<SupplierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<SupplierRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // null + open === create; a row === edit.
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SupplierRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Identifies the newest detail request so a slower earlier one can't overwrite
  // it when the user clicks through rows quickly.
  const detailReq = useRef(0);

  // `reloadKey` bumps after a create/edit/delete to pull the list fresh.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchSuppliers()
      .then((list) => { if (active) setRows(list); })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Couldn't load suppliers.");
          setRows([]);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.name, r.contactInfo ?? ""].some((v) => v.toLowerCase().includes(q)),
    );
  }, [rows, query]);

  const totals = useMemo(() => rollup(filtered), [filtered]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // GET /api/v1/suppliers/{supplierId} — the list row shows immediately and is
  // replaced by the fetched record, so the panel is never blank while loading.
  const openDetail = (row: SupplierRow) => {
    const req = ++detailReq.current;
    setDetail(row);
    setDetailError(null);
    setDetailLoading(true);
    fetchSupplier(row.id)
      .then((full) => {
        if (req !== detailReq.current) return;
        setDetail((cur) => (cur?.id === row.id ? full : cur));
      })
      .catch((err) => {
        if (req !== detailReq.current) return;
        setDetailError(err instanceof Error ? err.message : "Couldn't load this supplier.");
      })
      .finally(() => {
        if (req === detailReq.current) setDetailLoading(false);
      });
  };

  const closeDetail = () => {
    // Bumping the id orphans any in-flight response so it can't reopen the panel.
    detailReq.current++;
    setDetail(null);
    setDetailLoading(false);
    setDetailError(null);
  };

  // Errors propagate so the modal can surface them and stay open.
  const submitForm = async (payload: SupplierPayload) => {
    if (editing) {
      // PATCH is partial: send only what changed, and skip the round trip
      // entirely when nothing did.
      const patch = diffSupplier(editing, payload);
      if (Object.keys(patch).length === 0) return;
      await updateSupplier(editing.id, patch);
    } else {
      await createSupplier(payload);
    }
    setReloadKey((n) => n + 1);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteSupplier(pendingDelete.id);
      setPendingDelete(null);
      // Drop back a page if that row was the only one left on this one.
      setPage((p) => (pageRows.length === 1 && p > 1 ? p - 1 : p));
      setReloadKey((n) => n + 1);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Couldn't delete this supplier.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total suppliers" value={String(totals.total)} sub="In your organisation" image="/admin/material-building.webp" />
        <StatCard label="With contact" value={String(totals.withContact)} sub="Details on file" image="/admin/material-categories.webp" art="max-h-[54px]" />
        <StatCard label="With phone" value={String(totals.withPhone)} sub="Reachable by call" image="/admin/material-selected.webp" art="max-h-[54px]" />
        <StatCard label="With email" value={String(totals.withEmail)} sub="Reachable by email" image="/admin/material-rate.webp" />
      </div>

      {/* Tabs and the create action share a row; they stack on narrow screens. */}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        {tabBar}
        <button
          type="button"
          onClick={() => { setEditing(null); setFormOpen(true); }}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-end rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-5 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 cursor-pointer sm:self-auto"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Add supplier
        </button>
      </div>

      {/* Filter bar — same gold capsule as the materials tab, minus the category
          select: suppliers have nothing to group by. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search suppliers by name or contact info"
            className="h-11 w-full rounded-full bg-[#161514] pl-11 pr-10 text-[12.5px] text-white outline-none transition-colors placeholder:text-white/40 focus:bg-[#1B1A19]"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setPage(1); }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => { setQuery(""); setPage(1); }}
          disabled={!query}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Suppliers</h2>
        </header>

        {/* Sized so a full page of PAGE_SIZE rows shows without inner scroll. */}
        {/* min-w-0 keeps the table's min-width from widening the whole page. */}
        <div className="no-scrollbar max-h-[640px] min-w-0 overflow-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Supplier</Th>
                <Th>Contact info</Th>
                <Th className="rounded-r-xl pr-5 text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" /> Loading suppliers…
                  </span>
                </td></tr>
              ) : error ? (
                <tr><td colSpan={3} className="py-14 text-center text-sm">
                  <span className="text-[#F87171]">{error}</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={3} className="py-14 text-center text-sm text-white/45">
                  {query ? "No suppliers match your search." : "No suppliers yet."}
                </td></tr>
              ) : (
                pageRows.map((s, i) => (
                  <SupplierRowView
                    key={s.id}
                    s={s}
                    index={i}
                    onView={() => openDetail(s)}
                    onEdit={() => { setEditing(s); setFormOpen(true); }}
                    onDelete={() => { setDeleteError(null); setPendingDelete(s); }}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <SupplierDetailModal
        supplier={detail}
        loading={detailLoading}
        error={detailError}
        onClose={closeDetail}
      />

      <SupplierFormModal
        open={formOpen}
        supplier={editing}
        onClose={() => setFormOpen(false)}
        onSubmit={submitForm}
      />

      {pendingDelete && (
        <ConfirmDeleteModal
          title="Delete this supplier?"
          eyebrow="Suppliers"
          body={
            <>
              <span className="font-semibold text-white/80">{pendingDelete.name}</span> will be
              removed from your organisation's suppliers. Materials already sourced from them keep
              their records.
            </>
          }
          confirmLabel="Delete supplier"
          error={deleteError}
          busy={deleting}
          onCancel={() => { if (!deleting) { setPendingDelete(null); setDeleteError(null); } }}
          onConfirm={confirmDelete}
        />
      )}

      <Pager page={page} pageCount={pageCount} onPage={setPage} />
    </div>
  );
}

function SupplierRowView({
  s, index, onView, onEdit, onDelete,
}: {
  s: SupplierRow;
  index: number;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const cell = cellClass(index);
  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        <span className="font-medium text-white!">{s.name}</span>
      </Td>
      {/* Free text with newlines; flattened to one line here, in full in the
          detail modal and the title tooltip. */}
      <Td className={cell}>
        <span
          title={s.contactInfo ?? undefined}
          className={`block max-w-[420px] truncate ${s.contactInfo ? "text-white/70" : "text-white/30"}`}
        >
          {s.contactInfo?.split("\n").map((l) => l.trim()).filter(Boolean).join(" · ") || "—"}
        </span>
      </Td>
      <Td className={`${cell} pr-5`}>
        {/* Bare icon buttons, matching the materials/teams action clusters. */}
        <span className="flex items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={onView}
            aria-label={`View ${s.name}`}
            title="View supplier"
            className="p-1 text-[#818CF8] transition-colors hover:text-[#A5B4FC] cursor-pointer"
          >
            <Eye className="size-4" />
          </button>
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${s.name}`}
            title="Edit supplier"
            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${s.name}`}
            title="Delete supplier"
            className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer"
          >
            <Trash2 className="size-4" />
          </button>
        </span>
      </Td>
    </tr>
  );
}

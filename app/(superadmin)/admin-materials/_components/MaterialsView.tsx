"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, RotateCcw, Loader2, X, ChevronLeft, ChevronRight, Eye,
  Pencil, Trash2, Plus,
} from "lucide-react";
import SelectField from "@/components/ui/select-field";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  fetchMaterial, fetchMaterials, createMaterial, updateMaterial, deleteMaterial,
  diffMaterial, rollup, categoryLabel, unitByCategory,
  type MaterialPayload, type MaterialRow,
} from "./materials-data";
import MaterialDetailModal from "./MaterialDetailModal";
import MaterialFormModal from "./MaterialFormModal";

const PAGE_SIZE = 10;

export default function MaterialsView() {
  const [rows, setRows] = useState<MaterialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<MaterialRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // null + open === create; a row === edit.
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaterialRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MaterialRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Identifies the newest detail request so a slower earlier one can't overwrite
  // it when the user clicks through rows quickly.
  const detailReq = useRef(0);

  // Loaded once with category "all" and filtered client-side: the catalogue is
  // small, and refetching per category would flash the table on every change.
  // `reloadKey` bumps after a create/edit/delete to pull the list fresh.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchMaterials("all")
      .then((list) => { if (active) setRows(list); })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Couldn't load materials.");
          setRows([]);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  // Every category the API actually returned, sorted by the label the user
  // reads rather than the raw slug. Uncategorised rows get an explicit option so
  // they stay reachable instead of being filtered into nothing.
  const categoryOptions = useMemo(() => {
    const seen = [...new Set(rows.map((r) => r.category).filter(Boolean))];
    const named = seen
      .filter((c) => c !== "—")
      .map((c) => ({ value: c, label: categoryLabel(c) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    return [
      { value: "", label: "All categories" },
      ...named,
      ...(seen.includes("—") ? [{ value: "—", label: "Uncategorised" }] : []),
    ];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      // The display label is searched alongside the raw slug: the table shows
      // "Structural Steel", so that's what a user types — the slug alone
      // wouldn't match it.
      const matchesQuery =
        !q ||
        [
          r.name,
          r.category,
          categoryLabel(r.category),
          r.unit,
          r.description ?? "",
          String(r.rateInr),
        ].some((v) => v.toLowerCase().includes(q));
      return matchesQuery && (!category || r.category === category);
    });
  }, [rows, query, category]);

  const totals = useMemo(() => rollup(filtered), [filtered]);

  // Built from the whole catalogue, not the filtered view — the form's hint
  // shouldn't change because of an unrelated search.
  const unitHints = useMemo(() => unitByCategory(rows), [rows]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const resetAll = () => { setQuery(""); setCategory(""); setPage(1); };

  // GET /api/v1/materials/{materialId} — the list row is shown immediately and
  // replaced by the fetched record, so the panel is never blank while loading.
  const openDetail = (row: MaterialRow) => {
    const req = ++detailReq.current;
    setDetail(row);
    setDetailError(null);
    setDetailLoading(true);
    fetchMaterial(row.id)
      .then((full) => {
        if (req !== detailReq.current) return;
        setDetail((cur) => (cur?.id === row.id ? full : cur));
      })
      .catch((err) => {
        if (req !== detailReq.current) return;
        setDetailError(err instanceof Error ? err.message : "Couldn't load this material.");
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

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (row: MaterialRow) => { setEditing(row); setFormOpen(true); };

  // Errors propagate so the modal can surface them and stay open.
  const submitForm = async (payload: MaterialPayload) => {
    if (editing) {
      // PATCH is partial: send only what changed, and skip the round trip
      // entirely when nothing did.
      const patch = diffMaterial(editing, payload);
      if (Object.keys(patch).length === 0) return;
      await updateMaterial(editing.id, patch);
    } else {
      await createMaterial(payload);
    }
    setReloadKey((n) => n + 1);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteMaterial(pendingDelete.id);
      setPendingDelete(null);
      // Drop back a page if that row was the only one left on this one.
      setPage((p) => (pageRows.length === 1 && p > 1 ? p - 1 : p));
      setReloadKey((n) => n + 1);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Couldn't delete this material.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Materials
        </h1>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-5 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 cursor-pointer"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Add material
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total materials" value={String(totals.total)} sub="In the catalogue" image="/admin/material-building.webp" />
        <StatCard label="Categories" value={String(totals.categories)} sub="Distinct categories" image="/admin/material-categories.webp" art="max-h-[54px]" />
        <StatCard label="Selected" value={String(totals.selected)} sub="Marked as selected" image="/admin/material-selected.webp" art="max-h-[54px]" />
        <StatCard label="Average rate" value={inr(totals.avgRateInr)} sub="Across listed rates" image="/admin/material-rate.webp" />
      </div>

      {/* Filter bar — same gold capsule as the projects/teams pages. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <div className="w-full shrink-0 lg:w-[220px]">
          <SelectField
            value={category}
            onChange={(v) => { setCategory(v); setPage(1); }}
            options={categoryOptions}
            placeholder="All categories"
            ariaLabel="Category"
          />
        </div>

        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search materials by name, category or unit"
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
          onClick={resetAll}
          disabled={!query && !category}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">Material catalogue</h2>
        </header>

        {/* Height follows the data, capped so long lists scroll internally. */}
        {/* Sized so a full page of PAGE_SIZE rows shows without inner scroll. */}
        <div className="no-scrollbar max-h-[640px] overflow-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">Material</Th>
                <Th>Category</Th>
                <Th>Unit</Th>
                <Th className="text-right">Rate</Th>
                <Th className="rounded-r-xl pr-5 text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" /> Loading materials…
                  </span>
                </td></tr>
              ) : error ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm">
                  <span className="text-[#F87171]">{error}</span>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  {query || category
                    ? "No materials match your filters."
                    : "No materials in the catalogue yet."}
                </td></tr>
              ) : (
                pageRows.map((m, i) => (
                  <MaterialRowView
                    key={m.id}
                    m={m}
                    index={i}
                    onView={() => openDetail(m)}
                    onEdit={() => openEdit(m)}
                    onDelete={() => { setDeleteError(null); setPendingDelete(m); }}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <MaterialDetailModal
        material={detail}
        loading={detailLoading}
        error={detailError}
        onClose={closeDetail}
      />

      <MaterialFormModal
        open={formOpen}
        material={editing}
        categories={rows.map((r) => r.category)}
        unitHints={unitHints}
        onClose={() => setFormOpen(false)}
        onSubmit={submitForm}
      />

      {pendingDelete && (
        <ConfirmDeleteModal
          title="Delete this material?"
          eyebrow="Material catalogue"
          body={
            <>
              <span className="font-semibold text-white/80">{pendingDelete.name}</span> will be
              removed from the catalogue. Estimates already built from it keep their saved rate.
            </>
          }
          confirmLabel="Delete material"
          error={deleteError}
          busy={deleting}
          onCancel={() => { if (!deleting) { setPendingDelete(null); setDeleteError(null); } }}
          onConfirm={confirmDelete}
        />
      )}

      {pageCount > 1 && (
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <PagerButton disabled={page <= 1} onClick={() => setPage((n) => n - 1)} aria-label="Previous page">
            <ChevronLeft className="size-5" />
          </PagerButton>
          {pageNumbers(page, pageCount).map((n, i) =>
            n === "…" ? (
              <span key={`gap-${i}`} className="px-1 text-[14px] font-semibold text-white/45">…</span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n as number)}
                aria-current={n === page ? "page" : undefined}
                className={`grid size-10 place-items-center rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
                  n === page ? "bg-white/[0.09] text-white" : "text-white/70 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {n}
              </button>
            ),
          )}
          <PagerButton disabled={page >= pageCount} onClick={() => setPage((n) => n + 1)} aria-label="Next page">
            <ChevronRight className="size-5" />
          </PagerButton>
        </div>
      )}
    </div>
  );
}

function MaterialRowView({
  m, index, onView, onEdit, onDelete,
}: {
  m: MaterialRow;
  index: number;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  // Zebra stripe on cells: border-separate won't paint a <tr> background.
  const cell = `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
  return (
    <tr className="group text-[12.5px]">
      <Td className={`${cell} pl-5`}>
        {/* Description lives in the detail modal, not the row. */}
        <span className="font-medium text-white!">{m.name}</span>
      </Td>
      <Td className={`${cell} whitespace-nowrap text-white/70`}>{categoryLabel(m.category)}</Td>
      <Td className={`${cell} whitespace-nowrap text-white/70`}>{m.unit}</Td>
      <Td className={`${cell} whitespace-nowrap text-right font-semibold text-white`}>
        {m.rateInr > 0 ? `${inr(m.rateInr)} / ${m.unit}` : "—"}
      </Td>
      <Td className={`${cell} pr-5`}>
        {/* Bare icon buttons, matching the team/projects action clusters. */}
        <span className="flex items-center justify-center gap-0.5">
          <button
            type="button"
            onClick={onView}
            aria-label={`View ${m.name}`}
            title="View material"
            className="p-1 text-[#818CF8] transition-colors hover:text-[#A5B4FC] cursor-pointer"
          >
            <Eye className="size-4" />
          </button>
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${m.name}`}
            title="Edit material"
            className="p-1 text-[#22C55E] transition-colors hover:text-[#4ADE80] cursor-pointer"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${m.name}`}
            title="Delete material"
            className="p-1 text-[#EF4444] transition-colors hover:text-[#F87171] cursor-pointer"
          >
            <Trash2 className="size-4" />
          </button>
        </span>
      </Td>
    </tr>
  );
}

function StatCard({
  label, value, sub, image, art = "max-h-[68px]",
}: {
  label: string; value: string; sub: string; image: string;
  /** Per-card height cap: the flat geometric icons read larger than the
      shaded ones at the same height, so they're dialled back individually. */
  art?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-4 py-4">
      <div className="min-w-0">
        <p className="text-[12.5px] text-white/70">{label}</p>
        <p className="mt-1.5 font-[Canela,serif] text-[26px] font-bold leading-none text-white!">{value}</p>
        <p className="mt-2 text-[11.5px] text-white/45">{sub}</p>
      </div>
      {/* Decorative art sits beside the text at its natural size, so nothing
          is scaled up or cropped by the card edge. */}
      <img
        src={image}
        alt=""
        aria-hidden
        className={`pointer-events-none w-auto max-w-[38%] shrink-0 select-none object-contain ${art}`}
      />
    </div>
  );
}

// INR with Indian grouping, no decimals — rates are whole rupees.
function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-4 align-middle ${className}`}>{children}</td>;
}

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full border border-white/[0.09] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
    >
      {children}
    </button>
  );
}

// 1 … 4 5 6 … 20 — keeps the control narrow on long lists.
function pageNumbers(page: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(count - 1, page + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < count - 1) out.push("…");
  out.push(count);
  return out;
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, RotateCcw, Loader2, X, Eye, Plus, Receipt,
} from "lucide-react";
import SelectField from "@/components/ui/select-field";
import {
  fetchGstRate, fetchGstRates, createGstRate, isCurrent, rollup,
  ratePercentLabel, dateLabel,
  type GstRatePayload, type GstRateRow,
} from "./gst-data";
import GstRateDetailModal from "./GstRateDetailModal";
import GstRateFormModal from "./GstRateFormModal";
import { PAGE_SIZE, Pager, StatCard, Td, Th, cellClass } from "./table-parts";

const STATUS_OPTIONS = [
  { value: "", label: "All rates" },
  { value: "current", label: "Current only" },
  { value: "superseded", label: "Superseded only" },
];

export default function GstView({ tabBar, canManage = false }: { tabBar?: React.ReactNode; canManage?: boolean }) {
  const [rows, setRows] = useState<GstRateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<GstRateRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  // Identifies the newest detail request so a slower earlier one can't overwrite
  // it when the user clicks through rows quickly.
  const detailReq = useRef(0);

  // Loaded unfiltered and narrowed client-side: the rate table is small, and
  // refetching per filter would flash the table on every change.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchGstRates()
      .then((list) => { if (active) setRows(list); })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Couldn't load GST rates.");
          setRows([]);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesQuery =
        !q ||
        [r.hsnSacCode, ratePercentLabel(r.ratePercent), String(r.ratePercent)]
          .some((v) => v.toLowerCase().includes(q));
      const live = isCurrent(r);
      const matchesStatus =
        !status || (status === "current" ? live : !live);
      return matchesQuery && matchesStatus;
    });
  }, [rows, query, status]);

  // Current rates first, then newest history — the live rate for a code is what
  // you're usually looking for, and a stale one sorting above it would mislead.
  const sorted = useMemo(
    () =>
      [...filtered].sort((a, b) => {
        if (isCurrent(a) !== isCurrent(b)) return isCurrent(a) ? -1 : 1;
        const byCode = a.hsnSacCode.localeCompare(b.hsnSacCode);
        if (byCode !== 0) return byCode;
        return (b.effectiveFrom ?? "").localeCompare(a.effectiveFrom ?? "");
      }),
    [filtered],
  );

  const totals = useMemo(() => rollup(filtered), [filtered]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(pageStart, pageStart + PAGE_SIZE);

  const resetAll = () => { setQuery(""); setStatus(""); setPage(1); };

  // GET /api/v1/gst-rates/{id} — the list row is shown immediately and replaced
  // by the fetched record, so the panel is never blank while loading.
  const openDetail = (row: GstRateRow) => {
    const req = ++detailReq.current;
    setDetail(row);
    setDetailError(null);
    setDetailLoading(true);
    fetchGstRate(row.id)
      .then((full) => {
        if (req !== detailReq.current) return;
        setDetail((cur) => (cur?.id === row.id ? full : cur));
      })
      .catch((err) => {
        if (req !== detailReq.current) return;
        setDetailError(err instanceof Error ? err.message : "Couldn't load this rate.");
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
  const submitForm = async (payload: GstRatePayload) => {
    await createGstRate(payload);
    setReloadKey((n) => n + 1);
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Rate entries" value={String(totals.total)} sub="Including history" image="/admin/material-building.webp" />
        <StatCard label="HSN / SAC codes" value={String(totals.codes)} sub="Distinct codes" image="/admin/material-categories.webp" />
        <StatCard label="Current" value={String(totals.current)} sub="Rates in force" image="/admin/material-selected.webp" />
        <StatCard label="Average rate" value={`${totals.avgRatePercent}%`} sub="Across current rates" image="/admin/material-rate.webp" />
      </div>

      {/* Tabs and the create action share a row; they stack on narrow screens. */}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        {tabBar}
        {canManage && <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-end rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-5 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 cursor-pointer sm:self-auto"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Add GST rate
        </button>}
      </div>

      {/* Filter bar — same gold capsule as the other catalogue tabs. */}
      <div className="relative z-30 flex flex-col gap-2.5 rounded-2xl border border-[#C9A24D]/55 bg-[#100F0E] p-2.5 shadow-[0_0_0_1px_rgba(201,162,77,0.18),0_0_18px_0_rgba(201,162,77,0.42),0_0_38px_4px_rgba(201,162,77,0.20)] lg:flex-row lg:items-center lg:rounded-full">
        <div className="w-full shrink-0 lg:w-[220px]">
          <SelectField
            value={status}
            onChange={(v) => { setStatus(v); setPage(1); }}
            options={STATUS_OPTIONS}
            placeholder="All rates"
            ariaLabel="Rate status"
          />
        </div>

        <div className="group relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search by HSN / SAC code or rate"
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
          disabled={!query && !status}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[12.5px] font-bold tracking-wide text-[#F04438] transition-colors hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="size-4" /> RESET
        </button>
      </div>

      <section className="relative z-10 flex min-w-0 flex-col rounded-2xl border border-[#C9A24D]/60 bg-[#0D0C0B] px-4 pb-4 pt-5 shadow-[0_0_22px_-2px_rgba(201,162,77,0.22),0_18px_40px_-12px_rgba(0,0,0,0.85)]">
        <header className="px-2 pb-4">
          <h2 className="font-[Canela,serif] text-[16px] font-bold text-white!">GST rates</h2>
        </header>

        {/* min-w-0 keeps the table's min-width from widening the whole page. */}
        <div className="no-scrollbar max-h-[640px] min-w-0 overflow-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
            <thead>
              {/* Columns mirror GET /api/v1/gst-rates one-for-one. */}
              <tr className="text-[12.5px] font-semibold tracking-wide text-[#C9A24D]">
                <Th className="rounded-l-xl pl-5">HSN / SAC code</Th>
                <Th className="text-center">Rate percent</Th>
                <Th>Effective from</Th>
                <Th>Effective to</Th>
                <Th className="rounded-r-xl pr-5 text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm text-white/45">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" /> Loading GST rates…
                  </span>
                </td></tr>
              ) : error ? (
                <tr><td colSpan={5} className="py-14 text-center text-sm">
                  <span role="alert" className="text-[#F87171]">{error}</span>
                  <button type="button" onClick={() => setReloadKey(n => n + 1)} className="ml-3 underline">Retry GST rates</button>
                </td></tr>
              ) : pageRows.length === 0 ? (
                <tr><td colSpan={5} className="py-14 text-center">
                  <span className="mx-auto grid size-11 place-items-center rounded-xl bg-white/[0.04] text-white/25 ring-1 ring-white/[0.07]">
                    <Receipt className="size-5" strokeWidth={1.5} />
                  </span>
                  <p className="mt-3 text-sm text-white/50">
                    {query || status
                      ? "No rates match your filters."
                      : "No GST rates recorded yet."}
                  </p>
                  {!query && !status && (
                    <p className="mt-1 text-[12px] text-white/35">
                      Add a rate to start mapping HSN / SAC codes to their GST percentage.
                    </p>
                  )}
                </td></tr>
              ) : (
                pageRows.map((g, i) => (
                  <GstRateRowView
                    key={g.id}
                    g={g}
                    index={i}
                    onView={() => openDetail(g)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <GstRateDetailModal
        rate={detail}
        loading={detailLoading}
        error={detailError}
        onClose={closeDetail}
      />

      {canManage && <GstRateFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={submitForm}
      />}

      <Pager page={page} pageCount={pageCount} onPage={setPage} />
    </div>
  );
}

function GstRateRowView({
  g, index, onView,
}: {
  g: GstRateRow;
  index: number;
  onView: () => void;
}) {
  const cell = cellClass(index);
  const live = isCurrent(g);
  const from = dateLabel(g.effectiveFrom);
  const to = dateLabel(g.effectiveTo);
  return (
    <tr className={`group text-[12.5px] ${live ? "" : "opacity-60 transition-opacity hover:opacity-100"}`}>
      <Td className={`${cell} pl-5`}>
        {/* Monospaced so codes stay easy to scan and compare down the column. */}
        <span className="font-mono text-[12.5px] font-medium tracking-wide text-white!">
          {g.hsnSacCode}
        </span>
      </Td>
      <Td className={`${cell} whitespace-nowrap text-center`}>
        {/* Tabular figures so the decimal points line up down the column. */}
        <span className={`font-[Canela,serif] text-[16px] font-bold tabular-nums ${live ? "text-[#E5C158]" : "text-white/45"}`}>
          {ratePercentLabel(g.ratePercent)}
        </span>
      </Td>
      <Td className={`${cell} whitespace-nowrap tabular-nums text-white/70`}>
        {from ?? "-"}
      </Td>
      <Td className={`${cell} whitespace-nowrap tabular-nums ${to ? "text-white/70" : "text-white/30"}`}>
        {to ?? "-"}
      </Td>
      <Td className={`${cell} pr-5`}>
        {/* View only: the API is append-only, with no edit or delete. A new rate
            is recorded from the Add button. */}
        <span className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={onView}
            aria-label={`View rate for ${g.hsnSacCode}`}
            title="View rate"
            className="grid size-7 place-items-center rounded-lg text-[#818CF8] transition-colors hover:bg-[#818CF8]/12 hover:text-[#A5B4FC] cursor-pointer"
          >
            <Eye className="size-4" />
          </button>
        </span>
      </Td>
    </tr>
  );
}

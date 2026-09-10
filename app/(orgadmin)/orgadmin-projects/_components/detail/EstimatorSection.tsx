"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calculator, ChevronDown, Loader2, Trash2, History, GitCompare,
  AlertTriangle, Plus, Lock, Pencil, RefreshCw, ShieldCheck, X,
} from "lucide-react";
import {
  fetchProjectEstimates, fetchEstimate, startEstimate, removeEstimateItem,
  saveEstimateVersion, fetchEstimateVersions, compareEstimateVersions,
  fetchChangeRequests, resolveChangeRequest, fetchUsers,
  type BoqLine, type BoqTotals, type EstimateSummary, type EstimateDetail,
  type EstimateVersion, type EstimateComparison, type EstimateChangeRequest,
} from "@/lib/projects";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { money, num as qty } from "./boq-form";
import { TabSection, GoldButton, StatusBadge } from "./shared";
import BoqEstimator from "./BoqEstimator";
import {
  overrideEstimateItem,
  publishEstimate,
  recalculateEstimate,
} from "@/features/boq-estimator/lib/estimate-api";

// Mirrors the estimates payload: it carries no name, so the version identifies
// the row and the approval fields stand in for the rest.
const ESTIMATE_COLUMNS = [
  "Version", "Status", "Items", "Grand total", "Approved by", "Approved at", "Created", "Actions",
];

// The draft items nested under an estimate — the same rate build-up as the BOQ
// table, plus a per-item remove the estimate endpoint does expose.
const ITEM_COLUMNS = [
  "Item", "Category", "HSN/SAC", "Unit", "Qty", "Rate", "Base",
  "Wastage", "Margin", "Discount", "Taxable", "Actions",
];

export default function EstimatorSection({ projectId, onItemsChanged }: {
  projectId: string;
  // Refetches the BOQ table: approving syncs the items into it.
  onItemsChanged: () => void;
}) {
  const [estimates, setEstimates] = useState<EstimateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  // The expanded estimate's id; null when every row is collapsed.
  const [openId, setOpenId] = useState<string | null>(null);
  // Which estimate the history card shows while no row is expanded. Kept apart
  // from openId so switching it doesn't expand a row.
  const [historyId, setHistoryId] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchProjectEstimates(projectId)
      .then((list) => {
        if (!active) return;
        setEstimates(list);
        // Open the newest on first load so the working draft is in view.
        setOpenId((id) => id ?? list[0]?.id ?? null);
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : "Couldn't load estimates");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, reloadKey]);

  async function handleStart() {
    if (starting) return;
    setStarting(true);
    setError(null);
    try {
      const created = await startEstimate(projectId);
      reload();
      if (created?.id) setOpenId(created.id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Couldn't start an estimate");
    } finally {
      setStarting(false);
    }
  }

  // The estimate payload names the approver only by id, so the user directory
  // is read once and the id resolved against it. Cached in lib/projects, so
  // this costs nothing when another surface has already loaded it.
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((users) => {
        if (!active) return;
        const byId: Record<string, string> = {};
        for (const u of users) {
          const label = u.name?.trim() || u.email?.trim();
          if (u.id && label) byId[u.id] = label;
        }
        setUserNames(byId);
      })
      // A directory failure only costs the name — the id still renders.
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // The history card follows the expanded row, but stays put when every row is
  // collapsed — falling back to its own selection, then the newest estimate,
  // rather than disappearing. Snapshots belong to one estimate, so it always
  // needs a subject.
  const historyEstimate =
    estimates.find((e) => e.id === openId) ??
    estimates.find((e) => e.id === historyId) ??
    estimates[0] ??
    null;

  return (
    <>
    <TabSection
      title="BOQ estimator"
      icon={<Calculator className="size-[18px]" strokeWidth={1.75} />}
      action={
        <GoldButton onClick={handleStart}>
          {starting ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Start estimate
        </GoldButton>
      }
    >
      {loading ? (
        <Placeholder>
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Loading estimates…
          </span>
        </Placeholder>
      ) : error ? (
        <Placeholder tone="error">{error}</Placeholder>
      ) : estimates.length === 0 ? (
        <Placeholder>
          No estimates yet. Start one to build a draft from catalogue materials
          or free-text custom items.
        </Placeholder>
      ) : (
        // The header is an inset band with rounded ends rather than an edge-to-
        // edge rule, so the table carries its own side padding.
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full min-w-[900px] border-separate border-spacing-0">
            <thead>
              <tr className="bg-[#1A1917] text-left text-[11px] uppercase tracking-wider text-[#C9A24D] [&>th:first-child]:rounded-l-2xl [&>th:last-child]:rounded-r-2xl">
                {ESTIMATE_COLUMNS.map((c) => (
                  <th
                    key={c}
                    // Actions sits last, centred over its controls.
                    className={`px-5 py-4 font-semibold whitespace-nowrap ${
                      c === "Actions" ? "text-center" : ""
                    }`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {estimates.map((e) => (
                <EstimateRow
                  key={e.id}
                  projectId={projectId}
                  estimate={e}
                  open={openId === e.id}
                  onToggle={() => setOpenId((id) => (id === e.id ? null : e.id))}
                  onChanged={() => { reload(); onItemsChanged(); }}
                  approverName={e.approvedBy ? userNames[e.approvedBy] : undefined}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TabSection>

    {/* Its own card below, independent of whether a row is expanded. */}
    {historyEstimate && (
      <VersionHistory
        projectId={projectId}
        estimateId={historyEstimate.id}
        estimateVersion={historyEstimate.version}
        refreshKey={reloadKey}
        // Lets the card be pointed at another estimate without expanding it.
        estimates={estimates}
        onSelect={setHistoryId}
      />
    )}
    </>
  );
}

// One estimate. Everything below the summary row — items, versions, change
// requests — is fetched the first time it's expanded.
function EstimateRow({ projectId, estimate, open, onToggle, onChanged, approverName }: {
  projectId: string; estimate: EstimateSummary; open: boolean;
  onToggle: () => void;
  // Anything that changed the estimate server-side: refetches the list and BOQ.
  onChanged: () => void;
  // Resolved from the user directory; undefined until it loads, or if the
  // approver isn't in it.
  approverName?: string;
}) {
  const [detail, setDetail] = useState<EstimateDetail | null>(null);
  const [changeRequests, setChangeRequests] = useState<EstimateChangeRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set by a failed action; shown above the items rather than replacing them.
  const [actionError, setActionError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BoqLine | null>(null);
  const [editingItem, setEditingItem] = useState<BoqLine | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [detailKey, setDetailKey] = useState(0);
  const refresh = useCallback(() => setDetailKey((k) => k + 1), []);

  // Fetched whether or not the row is expanded: the list endpoint sends no item
  // count or totals, so the collapsed row would otherwise read "—" for both.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchEstimate(projectId, estimate.id)
      .then((d) => { if (active) setDetail(d); })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : "Couldn't load this estimate");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, estimate.id, detailKey]);

  // Fetched whether or not the row is expanded: an open request is the one
  // thing the team can't afford to miss, and gating it on expansion hid it
  // until someone happened to open the row.
  useEffect(() => {
    let active = true;
    fetchChangeRequests(projectId, estimate.id)
      .then((crs) => { if (active) setChangeRequests(crs); })
      .catch(() => { if (active) setChangeRequests([]); });
    return () => { active = false; };
  }, [projectId, estimate.id, detailKey]);

  const items = detail?.items ?? [];
  const isEditable = ["DRAFT", "GENERATED_DRAFT", "ADMIN_REVIEW", "CHANGES_REQUESTED"].includes(
    estimate.status.toUpperCase(),
  );
  const isPlannerEstimate = (detail?.sourceType ?? estimate.sourceType) === "PLANNER";
  // Detail first: the list payload omits both, and where it does send them the
  // detail response is the fresher of the two.
  const grandTotal =
    detail?.grandTotal ?? detail?.totals?.grandTotal ?? estimate.grandTotal;
  // `items.length` covers a detail response that reports items but no count.
  const itemCount = detail ? detail.itemCount ?? items.length : estimate.itemCount;
  const openRequest = changeRequests.find((c) => /open/i.test(c.status)) ?? null;
  const provisionalCount = items.filter((item) => item.isProvisional).length;

  // Mutations that return the estimate refresh from their own response; the
  // list refetches too, since totals and status live on the row above.
  async function run(action: () => Promise<unknown>, verb: string) {
    if (busy) return false;
    setBusy(true);
    setActionError(null);
    try {
      await action();
      refresh();
      onChanged();
      return true;
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : `Couldn't ${verb}`);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    const line = pendingDelete;
    if (!line?.id || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeEstimateItem(projectId, estimate.id, line.id);
      setPendingDelete(null);
      refresh();
      onChanged();
    } catch (e: unknown) {
      setDeleteError(e instanceof Error ? e.message : "Couldn't remove the item");
    } finally {
      setDeleting(false);
    }
  }

  function handlePublish() {
    if (
      provisionalCount > 0 &&
      !window.confirm(
        `This estimate contains ${provisionalCount} provisional allowance${provisionalCount === 1 ? "" : "s"}. Publish after confirming the assumptions and rate basis?`,
      )
    ) {
      return;
    }
    void run(() => publishEstimate(projectId, estimate.id), "publish the estimate");
  }

  // Draft-only actions. Held in a variable because they render either inside
  // the totals band or, with no totals to sit in, on their own below it.
  // Approval is the client's call and lives on their BOQ page — the admin
  // prepares the estimate, the customer accepts it.
  const draftActions = isEditable ? (
    <div className="flex flex-wrap items-center gap-2.5">
      {isPlannerEstimate && (
        <SecondaryButton
          onClick={() => run(() => recalculateEstimate(projectId, estimate.id), "recalculate the estimate")}
          disabled={busy}
          icon={<RefreshCw className="size-4" strokeWidth={1.75} />}
        >
          Recalculate
        </SecondaryButton>
      )}
      <SecondaryButton
        onClick={() => run(() => saveEstimateVersion(projectId, estimate.id), "save a snapshot")}
        disabled={busy || items.length === 0}
        icon={<History className="size-4" strokeWidth={1.75} />}
      >
        Save a snapshot
      </SecondaryButton>
      <GoldButton
        onClick={handlePublish}
        disabled={busy || items.length === 0}
      >
        <ShieldCheck className="size-4" strokeWidth={1.75} />
        Publish verified
      </GoldButton>
    </div>
  ) : null;

  return (
    <>
      {/* Rows sit directly on the card — no rules between them; the row's own
          spacing separates them, and the expanded panel below is an inset card
          that reads as its body. */}
      <tr
        className={`text-[13px] text-white/75 transition-colors ${
          open ? "" : "hover:bg-white/[0.02]"
        }`}
      >
        {/* The payload carries no name, so the version identifies the estimate.
            Still a toggle — the chevron just moved to the Actions column. */}
        <td className="px-5 py-5 whitespace-nowrap">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className={`font-semibold transition-colors cursor-pointer ${
              open ? "text-[#C9A24D]" : "text-white hover:text-[#C9A24D]"
            }`}
          >
            Version {estimate.version ?? "—"}
          </button>
        </td>
        <td className="px-5 py-5">
          <span className="inline-flex items-center gap-2">
            <StatusBadge status={estimate.status} />
            {openRequest && (
              <span
                title={openRequest.reason}
                className="inline-flex items-center gap-1 rounded-full bg-[#FB923C]/10 px-2 py-0.5 text-[11px] font-semibold text-[#FB923C] ring-1 ring-inset ring-[#FB923C]/30"
              >
                <AlertTriangle className="size-3" /> Changes
              </span>
            )}
          </span>
        </td>
        {/* Neither figure is on the list payload; both come from the detail
            fetch above, so they show a pulse until it resolves. */}
        <td className="px-5 py-5 whitespace-nowrap">
          {itemCount !== undefined ? (
            <span className="inline-flex min-w-[26px] justify-center rounded-md bg-white/[0.06] px-2 py-0.5 text-[12px] font-semibold tabular-nums text-white/80">
              {itemCount}
            </span>
          ) : loading ? (
            <span className="block h-5 w-8 animate-pulse rounded-md bg-white/[0.06]" />
          ) : (
            <span className="text-white/30">—</span>
          )}
        </td>
        <td className="px-5 py-5 whitespace-nowrap">
          {grandTotal !== undefined ? (
            <span className="font-semibold tabular-nums text-white">{money(grandTotal)}</span>
          ) : loading ? (
            <span className="block h-5 w-20 animate-pulse rounded-md bg-white/[0.06]" />
          ) : (
            <span className="text-white/30">—</span>
          )}
        </td>
        {/* The API returns a raw user id, resolved to a name against the user
            directory. Falls back to the short id when the directory hasn't
            loaded or doesn't carry them; the full id is always on hover. */}
        <td className="px-5 py-5 whitespace-nowrap">
          {estimate.approvedBy ? (
            <span
              title={estimate.approvedBy}
              className={approverName
                ? "text-[12.5px] text-white/75"
                : "font-mono text-[11.5px] text-white/55"}
            >
              {approverName ?? shortId(estimate.approvedBy)}
            </span>
          ) : (
            <span className="text-white/30">—</span>
          )}
        </td>
        <td className="px-5 py-5 whitespace-nowrap">
          <DateCell iso={estimate.approvedAt} />
        </td>
        <td className="px-5 py-5 whitespace-nowrap">
          <DateCell iso={estimate.createdAt} />
        </td>
        <td className="px-5 py-3">
          <div className="flex items-center justify-center gap-3">
            {/* Only a draft accepts items — every mutation 409s once approved, so
                an approved row says why the action is absent instead. */}
            {isEditable ? (
              /* Same gold pill as "Start estimate" above — one add action,
                 one look. */
              <GoldButton onClick={() => setAddOpen(true)}>
                <Plus className="size-4" strokeWidth={2.5} />
                Add
              </GoldButton>
            ) : (
              <span
                title="Approved estimates are locked"
                className="inline-flex items-center gap-1.5 text-[12px] text-white/35"
              >
                <Lock className="size-3.5" strokeWidth={1.75} /> Locked
              </span>
            )}

            {/* The expand control sits last, after the row's primary action. */}
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={open}
              aria-label={open ? "Collapse items" : "Show items"}
              title={open ? "Hide items" : "Show items"}
              // Bare control — the gold Add pill beside it carries the weight,
              // so a boxed chevron would compete with it.
              className={`grid size-7 shrink-0 place-items-center transition-colors cursor-pointer ${
                open ? "text-white" : "text-white/50 hover:text-white"
              }`}
            >
              {/* Points left while collapsed, swinging down once open — the
                  direction the panel expands. */}
              <ChevronDown
                className={`size-5 transition-transform ${open ? "" : "-rotate-90"}`}
                strokeWidth={2.25}
              />
            </button>
          </div>
        </td>
      </tr>

      {open && (
        <tr>
          {/* An inset rounded card rather than a full-bleed panel: it reads as
              the row's body while staying clear of the card's own edges. */}
          <td
            colSpan={ESTIMATE_COLUMNS.length}
            className="p-0 pb-3"
          >
            {loading ? (
              <Placeholder>
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" /> Loading draft items…
                </span>
              </Placeholder>
            ) : error ? (
              <Placeholder tone="error">{error}</Placeholder>
            ) : (
              <div className="flex flex-col gap-4 rounded-2xl bg-[#0B0A09] p-4">
                {openRequest && (
                  <ChangeRequestBanner
                    request={openRequest}
                    busy={busy}
                    onResolve={(note) =>
                      run(
                        () => resolveChangeRequest(projectId, estimate.id, openRequest.id, note),
                        "resolve the change request",
                      )
                    }
                  />
                )}

                {actionError && (
                  <p className="rounded-xl border border-[#F04438]/30 bg-[#F04438]/[0.07] px-4 py-3 text-[12.5px] text-[#F87171]">
                    {actionError}
                  </p>
                )}

                {items.length === 0 ? (
                  <p className="px-1 py-8 text-center text-[13px] text-white/45">
                    This estimate has no items yet.
                  </p>
                ) : (
                  <>
                    {/* Its own header band, like the estimates table above —
                        the item list is a table in its own right, not a note. */}
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[980px] border-separate border-spacing-0">
                        <thead>
                          {/* Darker than the rows below, so the band reads as
                              recessed rather than sitting on top of them. */}
                          <tr className="bg-[#131313] text-left text-[11.5px] text-[#C9A24D] [&>th:first-child]:rounded-tl-xl [&>th:last-child]:rounded-tr-xl">
                            {ITEM_COLUMNS.map((c) => (
                              <th key={c} className="px-4 py-3.5 font-semibold whitespace-nowrap">{c}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, i) => (
                            <tr
                              key={item.id ?? i}
                              // Fill and separator both sit on the cells: with
                              // border-separate neither paints on the row itself.
                              // Square at the foot — the gold totals rule closes
                              // the slab, so there's nothing to round against.
                              className="text-[12.5px] text-white/75 [&>td]:bg-[#1C1C1C] [&>td]:transition-colors hover:[&>td]:bg-[#232323] [&>td]:border-b [&>td]:border-white/[0.05] last:[&>td]:border-0"
                            >
                              <td className="px-4 py-3.5 font-medium text-white">{item.material}</td>
                              <td className="px-4 py-3.5 capitalize whitespace-nowrap">{item.category}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.hsnSac ?? "—"}</td>
                              <td className="px-4 py-3.5 whitespace-nowrap">{item.unit}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{qty(item.quantity)}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{money(item.unitRateInr)}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{money(item.baseInr)}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.wastagePercent}%</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.marginPercent}%</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.discountPercent}%</td>
                              <td className="px-4 py-3.5 font-semibold tabular-nums whitespace-nowrap text-white">
                                {money(item.taxableInr ?? item.totalInr)}
                              </td>
                              <td className="px-4 py-3.5">
                                {/* Removal is a draft-only action, like adding. */}
                                {isEditable && item.id && (
                                  <div className="flex items-center gap-3">
                                    <button
                                      type="button"
                                      aria-label={`Edit ${item.material}`}
                                      title="Override quantity, wastage, or rate"
                                      onClick={() => setEditingItem(item)}
                                      className="text-[#C9A24D] transition-colors hover:text-[#E3C077] cursor-pointer"
                                    >
                                      <Pencil className="size-4" strokeWidth={1.75} />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Remove ${item.material}`}
                                      title="Remove"
                                      onClick={() => setPendingDelete(item)}
                                      className="text-[#F04438] transition-colors hover:text-[#F87171] cursor-pointer"
                                    >
                                      <Trash2 className="size-4" strokeWidth={1.75} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* The estimate reports its own totals — shown as sent
                          rather than re-summed from the lines. Inside the scroll
                          container and on the table's own width, so it tracks the
                          columns instead of spanning the panel. Carries the draft
                          actions at its right end. */}
                      {detail?.totals && (
                        <div className="min-w-[980px]">
                          <EstimateTotals totals={detail.totals} actions={draftActions} />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Without a totals row to sit in, the actions stand alone. */}
                {(items.length === 0 || !detail?.totals) && draftActions}

              </div>
            )}
          </td>
        </tr>
      )}

      {addOpen && (
        <BoqEstimator
          open
          projectId={projectId}
          estimateId={estimate.id}
          estimateTitle={estimate.version !== undefined ? `Version ${estimate.version}` : undefined}
          onClose={() => setAddOpen(false)}
          onCreated={() => { refresh(); onChanged(); }}
        />
      )}

      {pendingDelete && (
        <ConfirmDeleteModal
          title="Remove this item?"
          eyebrow="Draft estimate"
          body={
            <>
              <span className="font-semibold text-white/80">{pendingDelete.material}</span>
              {" "}({pendingDelete.quantity.toLocaleString("en-IN")} {pendingDelete.unit}) will be
              removed from this draft. The material stays in the catalogue.
            </>
          }
          confirmLabel="Remove item"
          error={deleteError}
          busy={deleting}
          onCancel={() => { if (!deleting) { setPendingDelete(null); setDeleteError(null); } }}
          onConfirm={confirmDelete}
        />
      )}

      {editingItem?.id && (
        <EstimateItemOverrideModal
          item={editingItem}
          busy={busy}
          error={actionError}
          onCancel={() => setEditingItem(null)}
          onSubmit={(values) =>
            run(
              () => overrideEstimateItem(projectId, estimate.id, editingItem.id!, values),
              "save the override",
            ).then((saved) => { if (saved) setEditingItem(null); })
          }
        />
      )}

    </>
  );
}

function EstimateItemOverrideModal({ item, busy, error, onCancel, onSubmit }: {
  item: BoqLine;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (values: {
    quantity: number;
    unitRateInr: number;
    wastagePercent: number;
    overrideReason: string;
  }) => void;
}) {
  const [quantity, setQuantity] = useState(item.quantity);
  const [unitRateInr, setUnitRateInr] = useState(item.unitRateInr);
  const [wastagePercent, setWastagePercent] = useState(item.wastagePercent);
  const [overrideReason, setOverrideReason] = useState("");
  const field = "h-10 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/70";

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-2xl border border-[#C9A24D]/40 bg-[#151412] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#C9A24D]">QS override</p>
            <h3 className="mt-1 font-[Canela,serif] text-lg font-bold text-white">{item.material}</h3>
          </div>
          <button type="button" onClick={onCancel} disabled={busy} aria-label="Close" className="text-white/45 hover:text-white"><X className="size-5" /></button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="space-y-1.5 text-[11px] uppercase tracking-wide text-white/45">Quantity<input className={field} type="number" min="0.001" step="0.001" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></label>
          <label className="space-y-1.5 text-[11px] uppercase tracking-wide text-white/45">Rate (INR)<input className={field} type="number" min="0" step="0.01" value={unitRateInr} onChange={(e) => setUnitRateInr(Number(e.target.value))} /></label>
          <label className="space-y-1.5 text-[11px] uppercase tracking-wide text-white/45">Wastage %<input className={field} type="number" min="0" max="100" step="0.1" value={wastagePercent} onChange={(e) => setWastagePercent(Number(e.target.value))} /></label>
        </div>
        <label className="mt-4 block space-y-1.5 text-[11px] uppercase tracking-wide text-white/45">Override reason<textarea className={`${field} h-24 py-3`} value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Site condition, supplier quote, drawing revision…" /></label>
        {error && <p className="mt-3 text-[12px] text-[#F87171]">{error}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-full px-4 py-2 text-[13px] text-white/55 hover:text-white">Cancel</button>
          <button type="button" disabled={busy || overrideReason.trim().length < 3 || quantity <= 0 || unitRateInr < 0} onClick={() => onSubmit({ quantity, unitRateInr, wastagePercent, overrideReason: overrideReason.trim() })} className="inline-flex items-center gap-2 rounded-full bg-[#C9A24D] px-5 py-2 text-[13px] font-bold text-black disabled:opacity-40">
            {busy && <Loader2 className="size-4 animate-spin" />} Save override
          </button>
        </div>
      </div>
    </div>
  );
}

// The open change request, at the top of the draft so the team can't miss it —
// it also blocks approval until resolved.
function ChangeRequestBanner({ request, busy, onResolve }: {
  request: EstimateChangeRequest; busy: boolean;
  onResolve: (note?: string) => void;
}) {
  const [note, setNote] = useState("");
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-[#FB923C]/35 bg-[#FB923C]/[0.07] px-4 py-3.5">
      <div className="flex flex-wrap items-start gap-3">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#FB923C]" strokeWidth={2} />
        <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-white/80">
          <span className="font-semibold text-[#FB923C]">Client requested changes:</span>{" "}
          &ldquo;{request.reason}&rdquo;
        </p>
        <button
          type="button"
          onClick={() => (expanded ? onResolve(note) : setExpanded(true))}
          disabled={busy}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#FB923C]/45 px-3.5 text-[12px] font-bold text-[#FB923C] transition-colors hover:bg-[#FB923C]/15 disabled:opacity-50 cursor-pointer"
        >
          {busy && <Loader2 className="size-3.5 animate-spin" />}
          Mark resolved
        </button>
      </div>

      {/* The note is optional, so it's asked for only once resolving starts. */}
      {expanded && (
        <input
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note — eg:- Switched to tiles, updated pricing."
          className="mt-3 h-9 w-full rounded-lg border border-white/[0.09] bg-[#131211] px-3 text-[12.5px] text-[#F3EEE6] placeholder:text-[#5F5A55] outline-none focus:border-[#FB923C]/50"
        />
      )}
    </div>
  );
}

// Saved snapshots as their own card below the estimator, with a compare between
// any adjacent pair. Shown whether or not a row above is expanded.
function VersionHistory({
  projectId, estimateId, estimateVersion, refreshKey, estimates, onSelect,
}: {
  projectId: string; estimateId: string; estimateVersion?: number; refreshKey: number;
  // The estimates to switch between, and the setter that does it.
  estimates: EstimateSummary[];
  onSelect: (id: string) => void;
}) {
  const [versions, setVersions] = useState<EstimateVersion[]>([]);
  const [comparison, setComparison] = useState<EstimateComparison | null>(null);
  const [comparing, setComparing] = useState(false);
  // The snapshot whose Compare button is in flight, so the spinner shows on
  // that row rather than under the list.
  const [pendingFor, setPendingFor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    // Switching estimates must not leave the previous one's snapshots on screen.
    setComparison(null);
    fetchEstimateVersions(projectId, estimateId)
      .then((list) => { if (active) setVersions(list); })
      .catch(() => { if (active) setVersions([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, estimateId, refreshKey]);

  // A snapshot only becomes comparable once there's an earlier one to diff it
  // against, so the newest pair is the default.
  async function compare(a: number, b: number) {
    setComparing(true);
    setPendingFor(b);
    // Clears any previous diff so it can't sit under the wrong row while this
    // request is in flight.
    setComparison(null);
    try {
      setComparison(await compareEstimateVersions(projectId, estimateId, a, b));
    } catch {
      setComparison(null);
    } finally {
      setComparing(false);
      setPendingFor(null);
    }
  }

  return (
    <TabSection
      title="Version history"
      icon={<History className="size-[18px]" strokeWidth={1.75} />}
      action={
        // With one estimate this is a label; with several it switches between
        // them, so the history stays reachable without expanding a row.
        estimates.length > 1 ? (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {estimates.map((e) => {
              const active = e.id === estimateId;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onSelect(e.id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#C9A24D]/15 text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/40"
                      : "bg-white/[0.06] text-white/50 hover:text-white"
                  }`}
                >
                  v{e.version ?? "—"}
                </button>
              );
            })}
          </div>
        ) : estimateVersion !== undefined ? (
          <span className="shrink-0 rounded-full bg-white/[0.06] px-3 py-1 text-[12px] font-semibold text-white/60">
            Estimate v{estimateVersion}
          </span>
        ) : null
      }
    >
      {loading ? (
        <Placeholder>
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Loading versions…
          </span>
        </Placeholder>
      ) : versions.length === 0 ? (
        <Placeholder>
          No snapshots saved for this estimate yet. Use <span className="text-white/70">Save a
          snapshot</span> on the draft to freeze its items and totals.
        </Placeholder>
      ) : (
      <div className="px-5 pb-5">
      <ul className="flex flex-col gap-2">
        {versions.map((v, i) => {
          // Each row compares against the snapshot immediately before it.
          const previous = versions[i + 1];
          // The diff and the spinner belong to the row that launched them, so
          // both render inside this <li> rather than under the whole list.
          const isSubject = comparison?.versionB === v.snapshotVersion;
          const isPending = comparing && pendingFor === v.snapshotVersion;
          return (
            <li key={v.id} className="flex flex-col">
              <div
                className={`flex flex-wrap items-center gap-4 border border-white/[0.06] bg-[#131211] px-4 py-3 text-[12.5px] ${
                  // Squared off where the diff continues below it.
                  isSubject || isPending ? "rounded-t-xl border-b-0" : "rounded-xl"
                }`}
              >
                <span className="font-medium text-white">Version {v.snapshotVersion}</span>
                <span className="text-white/45">{formatDateTime(v.createdAt)}</span>
                {v.grandTotalInr !== undefined && (
                  <span className="font-semibold tabular-nums text-white/85">{money(v.grandTotalInr)}</span>
                )}
                <span className="text-white/35">{v.itemsSnapshot.length} items</span>
                {previous && (
                  <button
                    type="button"
                    onClick={() => compare(previous.snapshotVersion, v.snapshotVersion)}
                    disabled={comparing}
                    className={`ml-auto inline-flex items-center gap-1.5 text-[12px] font-semibold transition-opacity hover:opacity-80 disabled:opacity-50 cursor-pointer ${
                      isSubject ? "text-white/50" : "text-[#C9A24D]"
                    }`}
                  >
                    {isPending
                      ? <Loader2 className="size-3.5 animate-spin" />
                      : <GitCompare className="size-3.5" />}
                    Compare with v{previous.snapshotVersion}
                  </button>
                )}
              </div>

              {isPending && (
                <p className="inline-flex items-center gap-2 rounded-b-xl border border-white/[0.06] bg-[#0C0B0A] px-4 py-3 text-[12px] text-white/45">
                  <Loader2 className="size-3.5 animate-spin" /> Comparing…
                </p>
              )}

              {isSubject && !isPending && comparison && (
                <ComparisonResult
                  comparison={comparison}
                  onClose={() => setComparison(null)}
                />
              )}
            </li>
          );
        })}
      </ul>
      </div>
      )}
    </TabSection>
  );
}

function ComparisonResult({ comparison, onClose }: {
  comparison: EstimateComparison; onClose: () => void;
}) {
  const { versionA, versionB, itemsAdded, itemsRemoved, itemsChanged } = comparison;
  const unchanged =
    itemsAdded.length === 0 && itemsRemoved.length === 0 && itemsChanged.length === 0;

  // No top margin or radius: it butts against the version row above it, which
  // drops its own bottom border to match.
  return (
    <div className="rounded-b-xl border border-white/[0.06] bg-[#0C0B0A] px-4 py-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h5 className="text-[12px] font-semibold text-[#C9A24D]">
          v{versionA} → v{versionB}
        </h5>
        <button
          type="button"
          onClick={onClose}
          className="text-[11.5px] text-white/45 transition-colors hover:text-white cursor-pointer"
        >
          Close
        </button>
      </div>

      {unchanged ? (
        <p className="text-[12px] text-white/45">Nothing changed between these snapshots.</p>
      ) : (
        <div className="flex flex-col gap-2 text-[12px]">
          {itemsAdded.map((l, i) => (
            <DiffLine key={`a${i}`} tone="added" label={l.material}
              detail={`${qty(l.quantity)} ${l.unit}`} />
          ))}
          {itemsRemoved.map((l, i) => (
            <DiffLine key={`r${i}`} tone="removed" label={l.material}
              detail={`${qty(l.quantity)} ${l.unit}`} />
          ))}
          {itemsChanged.map((c, i) => (
            <DiffLine key={`c${i}`} tone="changed" label={c.label}
              detail={c.changedFields.join(", ") || "edited"} />
          ))}
        </div>
      )}
    </div>
  );
}

function DiffLine({ tone, label, detail }: {
  tone: "added" | "removed" | "changed"; label: string; detail: string;
}) {
  const style =
    tone === "added" ? { sign: "+", cls: "text-[#4ADE80]" }
    : tone === "removed" ? { sign: "−", cls: "text-[#F87171]" }
    : { sign: "~", cls: "text-[#FB923C]" };

  return (
    <p className="flex items-baseline gap-2">
      <span className={`font-mono font-bold ${style.cls}`}>{style.sign}</span>
      <span className="text-white/80">{label}</span>
      <span className="text-white/40">{detail}</span>
    </p>
  );
}

// The expanded estimate's own totals, as a compact strip below its items. The
// GST split is itemised the same way as the BOQ document totals: intra-state
// shows CGST + SGST, inter-state shows IGST.
function EstimateTotals({ totals, actions }: { totals: BoqTotals; actions?: React.ReactNode }) {
  const tax = totals.igst > 0
    ? [{ label: "IGST", value: totals.igst }]
    : [{ label: "CGST", value: totals.cgst }, { label: "SGST", value: totals.sgst }];

  // Same fill as the item rows, so the totals continue the table as its last
  // line; the gold rule marks the break. Actions sit at the right end.
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 rounded-b-xl border-t border-[#C9A24D]/50 bg-[#1C1C1C] px-4 py-4">
      {/* Each figure takes an equal share, so they space out across the strip
          rather than bunching at the left. */}
      <dl className="flex min-w-0 flex-1 flex-wrap items-start gap-x-10 gap-y-4">
        <Amount label="Sub total" value={money(totals.subtotal)} />
        {tax.map((t) => (
          <Amount key={t.label} label={t.label} value={money(t.value)} />
        ))}
        <Amount label="Total GST" value={money(totals.gst)} />
        <Amount label="Grand total" value={money(totals.grandTotal)} gold />
      </dl>
      {actions}
    </div>
  );
}

function Amount({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="flex min-w-[86px] flex-1 flex-col gap-1.5">
      <dt className="font-[Canela,serif] text-[12.5px] text-white/35">{label}</dt>
      <dd className={`text-[14px] font-semibold tabular-nums ${gold ? "text-[#C9A24D]" : "text-white"}`}>
        {value}
      </dd>
    </div>
  );
}

// Outlined pill for the draft's secondary actions, beside the green Approve.
function SecondaryButton({ children, icon, onClick, disabled }: {
  children: React.ReactNode; icon?: React.ReactNode;
  onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-9 items-center gap-2 rounded-full border border-[#C9A24D]/40 bg-[#C9A24D]/[0.07] px-4 text-[12.5px] font-bold text-[#C9A24D] transition-colors hover:bg-[#C9A24D]/15 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
    >
      {icon}
      {children}
    </button>
  );
}

// Date over time, so the two columns of timestamps scan down the page rather
// than reading as one long string.
function DateCell({ iso }: { iso?: string }) {
  if (!iso) return <span className="text-white/30">—</span>;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return <span className="text-white/30">—</span>;
  return (
    <span className="leading-tight">
      <span className="block text-[12.5px] text-white/75">
        {d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
      </span>
      <span className="block text-[11px] text-white/40">
        {d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
      </span>
    </span>
  );
}

// "user_01KY9NJ7W2MHG…" — the tail is noise in a column; the full value stays
// available on hover.
function shortId(id: string): string {
  const bare = id.replace(/^[a-z_]+_/i, "");
  return bare.length > 10 ? `${bare.slice(0, 10)}…` : bare;
}

// ISO timestamp → "13 Aug 2026, 17:28". Dashes when the field is null, which is
// how approved_by / approved_at arrive on a draft.
function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// Loading / empty / error body, sized so the card doesn't collapse.
function Placeholder({ children, tone }: { children: React.ReactNode; tone?: "error" }) {
  return (
    <div className={`px-5 py-14 text-center text-[13px] ${tone === "error" ? "text-[#F04438]" : "text-white/45"}`}>
      {children}
    </div>
  );
}

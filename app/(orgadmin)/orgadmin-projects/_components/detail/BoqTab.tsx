"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, Pencil, Trash2, CreditCard, ReceiptText, CircleDollarSign } from "lucide-react";
import { fetchProjectBoq, removeBoqLine, type BoqLine, type BoqTotals } from "@/lib/projects";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { money, num as qty } from "./boq-form";
import { TabSection, GoldButton } from "./shared";
import { useOptionalProjectAccess } from "@/lib/client/project-access-context";
import { PERMISSIONS } from "@/lib/permissions";
import BoqAnalysis from "./BoqAnalysis";
import AddBoqLineModal from "./AddBoqLineModal";
import EstimatorSection from "./EstimatorSection";
import EditBoqLineModal from "./EditBoqLineModal";
import ViewBoqLineModal from "./ViewBoqLineModal";

const SUB_TABS = [
  { key: "items", label: "BOQ Items" },
  { key: "material", label: "Material summary" },
  { key: "rate", label: "Rate analysis" },
  { key: "wastage", label: "Wastage & margin" },
  { key: "tax", label: "Tax details" },
];

// Ordered to read as the rate build-up the response describes: what was
// ordered → at what rate → base, then the adjustments, then taxable.
const COLUMNS = ["Material", "Category", "HSN/SAC", "Unit", "Qty", "Rate", "Base", "Wastage", "Margin", "Discount", "Taxable", "Actions"];


export default function BoqTab({ projectId }: { projectId: string }) {
  const [sub, setSub] = useState("items");
  const [lines, setLines] = useState<BoqLine[]>([]);
  const [totals, setTotals] = useState<BoqTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Null outside a ProjectAccessProvider (org-admin section), where the caller
  // is not permission-gated. A site supervisor holds boq:create_estimate but
  // not project:edit, so they may add an estimate line and not delete one.
  const access = useOptionalProjectAccess();
  const canCreate = !access || access.can(PERMISSIONS.boqCreateEstimate) || access.can(PERMISSIONS.projectEdit);
  const canModify = !access || access.can(PERMISSIONS.projectEdit);

  const [addOpen, setAddOpen] = useState(false);
  // The line being edited / viewed; null when closed.
  const [editing, setEditing] = useState<BoqLine | null>(null);
  const [viewing, setViewing] = useState<BoqLine | null>(null);
  // The line awaiting delete confirmation; null when the dialog is closed.
  const [pendingDelete, setPendingDelete] = useState<BoqLine | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Bumped to refetch after a create, edit or delete.
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    // Guards against a slow first response resolving after the project changed.
    let active = true;
    setLoading(true);
    setError(null);
    fetchProjectBoq(projectId)
      .then((boq) => { if (active) { setLines(boq.lines); setTotals(boq.totals); } })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : "Couldn't load BOQ");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId, reloadKey]);

  async function confirmDelete() {
    const line = pendingDelete;
    if (!line?.id || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeBoqLine(projectId, line.id);
      setPendingDelete(null);
      reload();
    } catch (e: unknown) {
      // Left open on failure so the message lands next to the action.
      setDeleteError(e instanceof Error ? e.message : "Couldn't remove BOQ line");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Totals sit above the card, not inside it — they summarise the whole
          BOQ rather than the table's current sub-tab. */}
      {!loading && !error && totals && <KpiRow totals={totals} lines={lines} />}

      <TabSection
        title="BOQ items"
        action={canCreate ? <GoldButton onClick={() => setAddOpen(true)}>+ Add BOQ</GoldButton> : undefined}
      >
        {/* Underline sub-tabs, flush with the header divider. */}
        <div className="border-b border-white/[0.07] px-5">
          <nav className="flex items-center gap-7 overflow-x-auto scrollbar-none">
            {SUB_TABS.map((t) => {
              const active = sub === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSub(t.key)}
                  className={`-mb-px shrink-0 border-b-2 px-0.5 pb-3 text-[13px] transition-colors cursor-pointer ${
                    active
                      ? "border-[#C9A24D] font-semibold text-[#C9A24D]"
                      : "border-transparent text-white/65 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>

        {loading ? (
          <Placeholder>
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> Loading BOQ…
            </span>
          </Placeholder>
        ) : error ? (
          <Placeholder tone="error"><span role="alert">{error}</span><button type="button" className="ml-3 underline" onClick={reload}>Retry BOQ</button></Placeholder>
        ) : lines.length === 0 ? (
          <Placeholder>No BOQ items have been added to this project yet.</Placeholder>
        ) : sub !== "items" ? (
          <BoqAnalysis section={sub} lines={lines} totals={totals} />
        ) : (
          <div className="p-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] overflow-hidden rounded-xl">
                <thead>
                  <tr className="bg-[#171614] text-left text-[12px] text-[#C9A24D]">
                    {COLUMNS.map((c) => (
                      <th key={c} className="px-4 py-3.5 font-semibold whitespace-nowrap">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, i) => (
                    <ItemRow
                      key={line.id ?? i}
                      line={line}
                      onView={() => setViewing(line)}
                      onEdit={line.id && canModify ? () => setEditing(line) : undefined}
                      onDelete={line.id && canModify ? () => setPendingDelete(line) : undefined}
                      showWrites={canModify}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <AddBoqLineModal
          open={addOpen}
          projectId={projectId}
          onClose={() => setAddOpen(false)}
          onCreated={reload}
        />

        <EditBoqLineModal
          open={editing !== null}
          projectId={projectId}
          line={editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />

        <ViewBoqLineModal
          open={viewing !== null}
          line={viewing}
          onClose={() => setViewing(null)}
        />

        {pendingDelete && (
          <ConfirmDeleteModal
            title="Remove this BOQ line?"
            eyebrow="Bill of quantities"
            body={
              <>
                <span className="font-semibold text-white/80">{pendingDelete.material}</span>
                {" "}({pendingDelete.quantity.toLocaleString("en-IN")} {pendingDelete.unit}) will be
                removed from this project&apos;s BOQ. The material stays in the catalogue.
              </>
            }
            confirmLabel="Remove line"
            error={deleteError}
            busy={deleting}
            onCancel={() => { if (!deleting) { setPendingDelete(null); setDeleteError(null); } }}
            onConfirm={confirmDelete}
          />
        )}
      </TabSection>

      {/* Totals stand on their own below the card, spanning its full width. */}
      {!loading && !error && totals && lines.length > 0 && <TotalsSummary totals={totals} />}

      {/* Drafts live alongside the BOQ: approving one syncs its items into the
          table above, so the estimator reloads it. */}
      <EstimatorSection projectId={projectId} onItemsChanged={reload} />
    </div>
  );
}

// Totals from the BOQ response; line count and margin come off the lines.
function KpiRow({ totals, lines }: { totals: BoqTotals; lines: BoqLine[] }) {
  const margin = lines.reduce((sum, l) => sum + l.marginInr, 0);
  const tiles = [
    { label: "Sub total", value: money(totals.subtotal), icon: CreditCard },
    { label: "Total GST", value: money(totals.gst), icon: ReceiptText },
    { label: "BOQ Lines", value: String(lines.length), icon: CreditCard },
    { label: "Grand total", value: money(totals.grandTotal), icon: CircleDollarSign },
    { label: "Margin impact", value: money(margin), icon: CircleDollarSign },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
      {tiles.map((t) => (
        <Kpi key={t.label} label={t.label} value={t.value} icon={t.icon} />
      ))}
    </div>
  );
}

function Kpi({ label, value, icon: Icon }: {
  label: string; value: string; icon: typeof CircleDollarSign;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#0D0C0B] px-4 py-4">
      <span className="text-[#C9A24D]">
        <Icon className="size-[18px]" strokeWidth={1.75} />
      </span>
      <p className="mt-3 truncate text-[12px] text-white/45">{label}</p>
      <p className="mt-1.5 truncate text-[17px] font-bold tabular-nums text-white">{value}</p>
    </div>
  );
}

function ItemRow({ line, onView, onEdit, onDelete, showWrites = true }: {
  line: BoqLine;
  // Absent, not disabled, when the caller lacks the permission — a greyed
  // control still advertises a feature they cannot use.
  showWrites?: boolean;
  onView: () => void;
  // Undefined when the line has no id — there'd be no endpoint target.
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <tr className="border-b border-white/[0.05] text-[13px] text-white/75 transition-colors last:border-0 hover:bg-[#141312]">
      <td className="px-4 py-4 font-medium text-white whitespace-nowrap">{line.material}</td>
      <td className="px-4 py-4 capitalize whitespace-nowrap">{line.category}</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{line.hsnSac ?? "-"}</td>
      <td className="px-4 py-4 whitespace-nowrap">{line.unit}</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{qty(line.quantity)}</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{money(line.unitRateInr)}</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{money(line.baseInr)}</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{line.wastagePercent}%</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{line.marginPercent}%</td>
      <td className="px-4 py-4 tabular-nums whitespace-nowrap">{line.discountPercent}%</td>
      <td className="px-4 py-4 font-semibold tabular-nums text-white whitespace-nowrap">
        {money(line.taxableInr ?? line.totalInr)}
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <RowAction label="View" onClick={onView} className="text-[#3B82F6] hover:text-[#60A5FA]">
            <Eye className="size-4" strokeWidth={1.75} />
          </RowAction>
          {showWrites && (
            <>
              <RowAction label="Edit" onClick={onEdit} className="text-[#22C55E] hover:text-[#4ADE80]">
                <Pencil className="size-4" strokeWidth={1.75} />
              </RowAction>
              <RowAction label="Delete" onClick={onDelete} className="text-[#F04438] hover:text-[#F87171]">
                <Trash2 className="size-4" strokeWidth={1.75} />
              </RowAction>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

// Document totals as their own full-width card below the table. The GST split
// is itemised so the tax figure is traceable rather than a lump sum:
// intra-state supply shows CGST + SGST, inter-state shows IGST.
function TotalsSummary({ totals }: { totals: BoqTotals }) {
  const tax = totals.igst > 0
    ? [{ label: "IGST", value: totals.igst }]
    : [{ label: "CGST", value: totals.cgst }, { label: "SGST", value: totals.sgst }];

  return (
    <section className="overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] px-6 py-5 shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)]">
      {/* Evenly distributed across the card on wide screens, stacked rows on
          narrow - the grand total keeps its own emphasis in both. */}
      <dl className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <Amount label="Subtotal" value={money(totals.subtotal)} />
        {tax.map((t) => (
          <Amount key={t.label} label={t.label} value={money(t.value)} muted />
        ))}
        <Amount label="Total GST" value={money(totals.gst)} />
        <div className="hidden h-10 w-px shrink-0 bg-white/[0.08] sm:block" aria-hidden />
        <div className="flex items-baseline justify-between gap-4 border-t border-white/[0.07] pt-3 sm:flex-1 sm:flex-col sm:items-start sm:gap-1 sm:border-0 sm:pt-0">
          <dt className="text-[12px] font-semibold uppercase tracking-wide text-white/50">Grand total</dt>
          <dd className="font-[Canela,serif] text-[22px] font-bold leading-none tabular-nums text-[#C9A24D]">
            {money(totals.grandTotal)}
          </dd>
        </div>
      </dl>
    </section>
  );
}

// One totals figure. `muted` marks a component of the sum shown beside it.
function Amount({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 sm:flex-1 sm:flex-col sm:items-start sm:justify-start sm:gap-1">
      <dt className={`text-[12px] ${muted ? "text-white/35" : "text-white/50"}`}>{label}</dt>
      <dd className={`text-[15px] tabular-nums ${muted ? "text-white/60" : "font-semibold text-white"}`}>
        {value}
      </dd>
    </div>
  );
}

// Greyed out when there's no handler — a line without an id has no endpoint target.
function RowAction({ label, className, onClick, children }: {
  label: string; className: string;
  onClick?: () => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={!onClick}
      className={`transition-colors disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${className}`}
    >
      {children}
    </button>
  );
}

// Loading / empty / error body, sized so the card doesn't collapse.
function Placeholder({ children, tone }: { children: React.ReactNode; tone?: "error" }) {
  return (
    <div className={`px-5 py-14 text-center text-[13px] ${tone === "error" ? "text-[#F04438]" : "text-white/45"}`}>
      {children}
    </div>
  );
}

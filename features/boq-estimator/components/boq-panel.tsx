"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Boxes, Grid3x3, Droplets, Zap, PaintRoller,
  Package, Search, ArrowDownRight, Clock, Calculator
} from "lucide-react";
import { PageHeader, PageHeaderMeta } from "@/components/ui/page-header";
import { HeroStat } from "@/app/(client-portal)/dashboard/_components/detail/shared";
import { Tabs } from "@/components/ui/tabs";
import { ToolbarContainer, ToolbarActions, ToolbarSearch } from "@/components/ui/toolbar";
import { Select } from "@/components/ui/select";
import { useProjectAccess } from "@/lib/client/project-access-context";
import { fetchProjectResource, isForbidden } from "@/lib/client/project-data";
import { fetchProjectEstimates, fetchEstimate, type EstimateDetail } from "@/lib/projects";
import { fetchMaterials } from "@/lib/client/materials";
import { formatLastUpdated, newestTimestamp } from "@/lib/format-timestamp";
import { fetchSuppliers } from "@/app/(orgadmin)/orgadmin-materials/_components/suppliers-data";
import { EstimateApproval } from "./estimate-approval";

type BoqLine = {
  id: string;
  /** Set when the line came from the catalogue — resolves its supplier. */
  materialId?: string;
  label: string;
  category: string;
  quantity: number;
  // Quantity after wastage, from the line's rate snapshot.
  effectiveQuantity: number;
  unitRate: number;
  unit: string;
  // The build-up behind `taxable`: base → +margin → −discount.
  base: number;
  wastagePercent: number;
  marginPercent: number;
  discountPercent: number;
  // Pre-tax value of the line, as reported.
  taxable: number;
  // The line's share of the document GST — the backend splits tax only at the
  // document level, so this is apportioned, not reported. Filled in after the
  // subtotal is known.
  gst: number;
  total: number;
};

// Mirrors the API payload: { lines, subtotal, cgst, sgst, igst, gst, grandTotal }.
// The three GST components are reported separately (intra-state splits into
// CGST+SGST, inter-state uses IGST), with `gst` as their total.
type BoqTotals = {
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  gst: number;
  grandTotal: number;
  gstRate: number;
};

type BoqResponse = {
  lines: BoqLine[];
  totals: BoqTotals;
};

const num = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
};

const str = (v: unknown): string => (typeof v === "string" ? v : "");

// GET /api/v1/projects/{projectId}/boq is proxied by the BFF, which passes the
// backend payload through untouched. Field names aren't guaranteed to match the
// old local shape, so each line is normalised and snake_case is accepted
// alongside camelCase; totals are recomputed when the response omits them.
function normalize(raw: unknown): BoqResponse {
  const body = (raw ?? {}) as Record<string, unknown>;
  const rawLines = Array.isArray(body.lines)
    ? body.lines
    : Array.isArray(body.items)
      ? body.items
      : Array.isArray(raw)
        ? (raw as unknown[])
        : [];

  const lines: BoqLine[] = rawLines.map((entry, i) => {
    const l = (entry ?? {}) as Record<string, unknown>;
    const snap = (l.rate_snapshot_json ?? l.rateSnapshotJson ?? {}) as Record<string, unknown>;
    const quantity = num(l.quantity ?? l.qty);
    const unitRate = num(l.unitRate ?? l.unit_rate_inr ?? l.unitRateInr ?? l.rate);
    // The line's own value is its taxable amount — tax is only split at the
    // document level, so there's no per-line GST to add on top.
    const taxable = num(l.taxable_amount_inr ?? l.taxableAmountInr ?? snap.taxableAmountInr);
    return {
      id: str(l.id ?? l.lineId ?? l.line_id) || `boq-${i}`,
      materialId: str(l.materialId ?? l.material_id) || undefined,
      label: str(l.label ?? l.name ?? l.description) || "Untitled item",
      category: str(l.category ?? l.categoryName ?? l.category_name),
      quantity,
      effectiveQuantity: num(snap.effectiveQuantity) || quantity,
      unitRate,
      unit: str(l.unit ?? l.uom),
      base: num(snap.baseAmount) || quantity * unitRate,
      wastagePercent: num(l.wastage_percent ?? l.wastagePercent ?? snap.wastagePercent),
      marginPercent: num(l.margin_percent ?? l.marginPercent ?? snap.marginPercent),
      discountPercent: num(l.discount_percent ?? l.discountPercent ?? snap.discountPercent),
      taxable: taxable || quantity * unitRate,
      // Apportioned below, once the document subtotal is known.
      gst: 0,
      total: num(l.total ?? l.amount) || taxable || quantity * unitRate,
    };
  });

  // The backend sends totals flat: { lines, subtotal, cgst, sgst, igst, gst,
  // grandTotal }. Fall back to a nested `totals` object, then to summing lines.
  const t = (body.totals ?? body) as Record<string, unknown>;
  const subtotal = num(t.subtotal) || lines.reduce((sum, l) => sum + l.total, 0);

  const cgst = num(t.cgst);
  const sgst = num(t.sgst);
  const igst = num(t.igst);
  // `gst` is the reported total; fall back to summing the components, since a
  // payload may carry the split without the aggregate.
  const gst = num(t.gst) || cgst + sgst + igst;

  // Derived from the figures actually returned rather than assumed at 18% — a
  // zero subtotal leaves the rate unknown, not "18%".
  const gstRate = num(t.gstRate ?? t.gst_rate) || (subtotal > 0 ? gst / subtotal : 0);

  // Per-line GST isn't reported — tax is split only across the document — so
  // each line takes its share of the total in proportion to its taxable value.
  // The line totals therefore still sum to the reported grand total.
  if (subtotal > 0 && gst > 0) {
    for (const line of lines) {
      line.gst = (line.taxable / subtotal) * gst;
      line.total = line.taxable + line.gst;
    }
  }

  return {
    lines,
    totals: {
      subtotal,
      cgst,
      sgst,
      igst,
      gst,
      gstRate,
      grandTotal: num(t.grandTotal ?? t.grand_total) || subtotal + gst,
    },
  };
}

// The draft estimate arrives already normalised by lib/projects (same per-line
// fields as the BOQ, under different names), so it's adapted rather than run
// through normalize() a second time. Per-line GST is apportioned here for the
// same reason as above: the backend splits tax only at the document level.
function fromEstimate(detail: EstimateDetail): BoqResponse {
  const lines: BoqLine[] = detail.items.map((l, i) => {
    const taxable = l.taxableInr ?? l.totalInr;
    return {
      id: l.id || `estimate-line-${i}`,
      materialId: l.materialId,
      label: l.material,
      category: l.category === "—" ? "" : l.category,
      quantity: l.quantity,
      effectiveQuantity: l.effectiveQuantity,
      unitRate: l.unitRateInr,
      unit: l.unit === "—" ? "" : l.unit,
      base: l.baseInr,
      wastagePercent: l.wastagePercent,
      marginPercent: l.marginPercent,
      discountPercent: l.discountPercent,
      taxable,
      gst: 0,
      total: l.totalInr,
    };
  });

  const subtotal = detail.totals?.subtotal ?? lines.reduce((sum, l) => sum + l.total, 0);
  const gst = detail.totals?.gst ?? 0;
  const gstRate = detail.totals?.gstRate || (subtotal > 0 ? gst / subtotal : 0);

  if (subtotal > 0 && gst > 0) {
    for (const line of lines) {
      line.gst = (line.taxable / subtotal) * gst;
      line.total = line.taxable + line.gst;
    }
  }

  return {
    lines,
    totals: {
      subtotal,
      cgst: detail.totals?.cgst ?? 0,
      sgst: detail.totals?.sgst ?? 0,
      igst: detail.totals?.igst ?? 0,
      gst,
      gstRate,
      grandTotal: detail.grandTotal ?? detail.totals?.grandTotal ?? subtotal + gst,
    },
  };
}

// The shared toolbar primitives are light-only and used by other pages, so the
// dark skin is passed in rather than forking them. Mirrors material-hub.
const darkField =
  "h-14 pl-14 pr-4 rounded-2xl bg-[#0F0F10] border-transparent text-[15px] font-normal text-white " +
  "placeholder:text-white/40 shadow-none hover:shadow-none hover:border-transparent " +
  "focus:border-transparent focus:ring-1 focus:ring-[#C9A24D]/40";

const tabs = ["All", "Structure", "Flooring", "Electrical", "Plumbing", "Finishes", "MEP"] as const;

// Department of a BOQ line. Matched on the category and the item's own name — the
// line id is a uuid (or "boq-3"), so testing it never matched a product word and
// sent every structural line to the MEP fallback.
function classify(line: BoqLine): { tab: string; icon: typeof Boxes } {
  const hay = `${line.category} ${line.label}`.toLowerCase();
  if (/tile|floor|marble|granite|vitrified|ceramic/.test(hay)) {
    return { tab: "Flooring", icon: Grid3x3 };
  }
  if (/pipe|plumb|sanitary|bath|cpvc|upvc|drain/.test(hay)) {
    return { tab: "Plumbing", icon: Droplets };
  }
  if (/wire|elect|cable|switch|conduit|circuit/.test(hay)) {
    return { tab: "Electrical", icon: Zap };
  }
  if (/paint|finish|putty|primer|polish|emulsion|enamel/.test(hay)) {
    return { tab: "Finishes", icon: PaintRoller };
  }
  // The real category values — cement, steel, aggregate, block — not just the
  // "civil"/"structural" umbrellas the old version looked for.
  if (/cement|concrete|rmc|mortar|steel|tmt|rebar|iron|sand|aggregate|gravel|grit|block|brick|aac|masonry|civil|structural/.test(hay)) {
    return { tab: "Structure", icon: Boxes };
  }
  return { tab: "MEP", icon: Package };
}

export function BoqPanel() {
  const { projectId } = useProjectAccess();

  const { data: approved } = useQuery({
    queryKey: ["project-boq", projectId],
    queryFn: async () => {
      const res = await fetchProjectResource<unknown>(projectId, "boq");
      // A 403 means BOQ is gated off for this user; PermissionGate already
      // handles the page-level case, so render an empty estimate rather than
      // surfacing an error.
      return isForbidden(res) ? normalize(null) : normalize(res);
    },
    enabled: !!projectId,
    retry: false,
  });

  // The newest estimate is normally the one under negotiation. An empty draft
  // created with "Start estimate" is not useful to the homeowner, though: it
  // must not hide the previous published estimate while it is awaiting approval.
  const { data: estimates } = useQuery({
    queryKey: ["project-estimates", projectId],
    queryFn: () => fetchProjectEstimates(projectId),
    enabled: !!projectId,
    retry: false,
  });

  const selected = (estimates ?? [])
    .find(
      (estimate) =>
        !/superseded/i.test(estimate.status) && (estimate.itemCount ?? 0) > 0,
    ) ?? null;
  const current = selected ?? estimates?.[0] ?? null;
  const { data: currentDetail } = useQuery({
    queryKey: ["estimate", projectId, current?.id],
    queryFn: () => fetchEstimate(projectId, current!.id),
    enabled:
      !!projectId &&
      !!current?.id &&
      !/approved/i.test(current.status),
    retry: false,
  });
  const draft =
    current && !/approved/i.test(current.status)
      ? currentDetail ?? null
      : null;

  // The hero figures and the material table report the project BOQ — what has
  // actually been approved onto the project. A pending draft is a proposal, not
  // the position, so it gets its own section below rather than replacing these
  // numbers; the BOQ stands even while an estimate is under negotiation.
  const data = approved;
  // A draft exists and hasn't been approved yet — surfaced as a flag, not as a
  // replacement for the figures.
  const hasPendingDraft = !!draft && draft.items.length > 0;

  // Newest of the approval and creation stamps on the estimate these figures
  // came from. Dropped when neither is dated.
  const lastUpdated = formatLastUpdated(
    newestTimestamp(current?.approvedAt, current?.createdAt)
  );

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProjectResource<any>(projectId, ""),
    enabled: !!projectId,
    retry: false,
  });

  const rawProjectName =
    project && !isForbidden(project)
      ? (project.project?.projectName ?? project.project?.name ?? project.name ?? "BOQ Estimator")
      : "BOQ Estimator";
  const projectName = rawProjectName && rawProjectName !== "BOQ Estimator"
    ? rawProjectName.trim().charAt(0).toUpperCase() + rawProjectName.trim().slice(1)
    : rawProjectName;

  const [activeTab, setActiveTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [supplier, setSupplier] = useState("all");

  // A BOQ line carries materialId but no supplier — the response has no field for
  // it. So the catalogue resolves line -> material -> supplierId, and the
  // suppliers list turns that id into a name.
  const { data: materials = [] } = useQuery({
    queryKey: ["materials", "all"],
    queryFn: () => fetchMaterials("all"),
    retry: false,
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => fetchSuppliers().catch(() => []),
    retry: false,
  });

  const lines = data?.lines ?? [];

  // materialId -> supplierId, for the lookup below.
  const supplierByMaterial = useMemo(
    () => new Map(materials.map((m) => [m.id, m.supplierId])),
    [materials],
  );

  // The supplier behind a line, or null when it can't be resolved (no materialId,
  // a material outside the catalogue, or a material with no supplier set).
  const supplierIdFor = (line: BoqLine): string | null =>
    (line.materialId ? supplierByMaterial.get(line.materialId) ?? null : null);

  // Every supplier GET /api/v1/suppliers returns, named from that response and
  // listed alphabetically — one supplying nothing in this BOQ still appears, so
  // the list matches the Suppliers table rather than silently hiding rows. A
  // supplierId referenced by a line but missing from the response is appended, so
  // no line becomes unreachable.
  const supplierOptions = useMemo(() => {
    const rows = suppliers.map((sp) => ({ value: sp.id, label: sp.name }));
    const known = new Set(suppliers.map((sp) => sp.id));
    const orphans = [...new Set(lines.map(supplierIdFor).filter(Boolean) as string[])]
      .filter((id) => !known.has(id))
      .map((id) => ({ value: id, label: id }));
    return [
      { value: "all", label: "Supplier" },
      ...[...rows, ...orphans].sort((a, b) => a.label.localeCompare(b.label)),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, suppliers, supplierByMaterial]);

  // Departments present in this BOQ, from the same classifier the tabs use — the
  // old list was a fixed four that didn't have to match the data.
  const departmentOptions = useMemo(() => {
    const present = [...new Set(lines.map((l) => classify(l).tab))].sort();
    return [
      { value: "all", label: "Department" },
      ...present.map((t) => ({ value: t, label: t })),
    ];
  }, [lines]);

  // Every figure below comes straight from the payload — no invented loadings.
  // The backend reports subtotal, the three GST components, and grandTotal.
  const subtotal = data?.totals.subtotal ?? 0;
  const cgst = data?.totals.cgst ?? 0;
  const sgst = data?.totals.sgst ?? 0;
  const igst = data?.totals.igst ?? 0;
  const gst = data?.totals.gst ?? 0;
  const grandTotal = data?.totals.grandTotal ?? 0;
  const gstRate = data?.totals.gstRate ?? 0;

  // `--` is reserved for "the request hasn't resolved". Once a payload arrives,
  // its figures are shown as reported — a zeroed BOQ reads ₹0, not "--", so the
  // hero reflects the backend rather than second-guessing it.
  const hasTotals = Boolean(data);

  const visibleLines = useMemo(() => {
    let matched = activeTab === "All" ? lines : lines.filter((l) => classify(l).tab === activeTab);
    // Department and supplier were both inert before — the state was set but never
    // read, so choosing one changed nothing.
    if (department !== "all") matched = matched.filter((l) => classify(l).tab === department);
    if (supplier !== "all") matched = matched.filter((l) => supplierIdFor(l) === supplier);
    if (!searchQuery.trim()) return matched;
    return matched.filter((l) => l.label.toLowerCase().includes(searchQuery.toLowerCase()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, activeTab, department, supplier, searchQuery, supplierByMaterial]);

  const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  // Trims the float tail on snapshot quantities (24.380000000000003 → 24.38).
  const qty = (n: number) => Number(n.toFixed(2)).toLocaleString("en-IN");

  return (
    <div className="font-sans text-white min-h-[90vh] pb-16">

      {/* One constrained column so the hero and workspace share an edge. */}
      <div className="max-w-[1400px] mx-auto w-full">

        {/* ── 1. EXECUTIVE DASHBOARD HERO ───────────────────────────────────── */}
        {/* Gold-bordered panel wrapping the title + KPI row, matching the
          material hub / live monitor heroes. */}
        <div className="relative rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 pt-4 sm:p-6 sm:pt-5 md:p-8 md:pt-6 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          <PageHeader
            dark
            className="pb-0 mb-0 border-b-0"
            title={<span className="capitalize">{projectName}</span>}
            metadata={
              <>
                {/* The figures below are the approved BOQ. A pending draft is
                  flagged here so the client knows a revision is in play — its
                  detail sits in the estimator section further down. */}
                {hasPendingDraft && (
                  <PageHeaderMeta
                    dark
                    label="Pending"
                    value={current?.version ? `Draft · version ${current.version}` : "Draft"}
                  />
                )}
                {lastUpdated ? (
                  <PageHeaderMeta dark label="Last Updated" value={lastUpdated} icon={Clock} labelIcon />
                ) : null}
              </>
            }
            kpis={
              <>
                {/* Values as the backend reports them; "--" only while loading.
                  Ordered as the estimate builds up — count, then base, then tax,
                  landing on the grand total. */}
                <HeroStat label="Lines" value={hasTotals ? String(lines.length) : "--"} image="/customer/boq-lines.webp" />
                <HeroStat label="Sub total" value={hasTotals ? inr(subtotal) : "--"} compact image="/customer/boq-subtotal.webp" />
                <HeroStat
                  label="GST"
                  value={hasTotals ? inr(gst) : "--"}
                  // Rate only shown when the payload gives us one to show.
                  unit={gstRate > 0 ? `${Math.round(gstRate * 100)}%` : undefined}
                  compact
                  image="/customer/boq-gst.webp"
                  imageClassName="scale-[1.1]"
                />
                <HeroStat label="Grand total" value={hasTotals ? inr(grandTotal) : "--"} compact image="/customer/boq-grand-total.webp" imageClassName="scale-[1.1]" />
              </>
            }
          />
        </div>

        <div className="py-8 flex flex-col lg:flex-row gap-8 items-start">

          {/* ── 2. MAIN WORKSPACE (LEFT) ────────────────────────────────────── */}
          <div className="flex-1 min-w-0 space-y-6">

            {/* Command Bar (Search & Filters) */}
            {/* The toolbar primitives ship light-only and are shared, so the dark
              skin is passed in rather than forking them. */}
            <ToolbarContainer className="gap-3">
              <ToolbarSearch
                placeholder="Ask AI to find material, suppliers or insights"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                containerClassName="max-w-xl [&>svg]:size-4.5 [&>svg]:text-white/40 [&>svg]:left-5"
                className={darkField}
              />

              {/* overflow-visible undoes ToolbarActions' default overflow-x-auto,
                which is a clipping context — it cropped the open dropdown to the
                row's height. The panels are absolutely positioned, so no z-index
                can escape it. */}
              <ToolbarActions className="lg:w-auto gap-3 overflow-visible">
                <Select
                  dark
                  options={departmentOptions}
                  value={department}
                  onChange={setDepartment}
                  aria-label="Department"
                  className="w-auto shrink-0"
                  buttonClassName="h-14 w-auto rounded-2xl px-5 bg-[#141414] border-transparent text-[15px] font-medium text-white"
                  listClassName="w-max min-w-full"
                  optionClassName="whitespace-nowrap"
                />
                <Select
                  dark
                  options={supplierOptions}
                  value={supplier}
                  onChange={setSupplier}
                  aria-label="Supplier"
                  className="w-auto shrink-0"
                  buttonClassName="h-14 w-auto rounded-2xl px-5 bg-[#141414] border-transparent text-[15px] font-medium text-white"
                  listClassName="w-max min-w-full"
                  optionClassName="whitespace-nowrap"
                />
              </ToolbarActions>
            </ToolbarContainer>

            {/* Segmented Navigation Tabs */}
            <Tabs
              dark
              tabs={tabs.map(t => ({ id: t, label: t }))}
              activeTab={activeTab}
              onChange={(id) => setActiveTab(id)}
            />

            {/* Line items. A table rather than cards: every line carries the same
              eight figures, and columns let them be compared down the page. */}
            {visibleLines.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center bg-[#121214] rounded-[24px] border border-dashed border-[#C9923B]/40">
                <Search className="size-8 text-white/25 mb-3" />
                <p className="text-[15px] font-bold text-white/50">No materials found.</p>
                <p className="text-[13px] text-white/45">Ask the AI Copilot to suggest alternatives.</p>
              </div>
            ) : (
              <div className="bg-[#121214] rounded-[24px] border border-[#C9923B]/45 overflow-hidden">
                <h2 className="px-6 pt-6 pb-4 font-[Canela,serif] text-[19px] font-bold text-white!">
                  Bill of quantities
                </h2>
                <div className="overflow-x-auto px-3 pb-3">
                  <table className="w-full min-w-[880px] border-separate border-spacing-0">
                    <thead>
                      {/* Inset band with rounded ends, sitting inside the card
                        rather than spanning edge to edge. */}
                      <tr className="bg-[#1A1917] [&>th:first-child]:rounded-l-2xl [&>th:last-child]:rounded-r-2xl">
                        <Th className="pl-6">Material</Th>
                        <Th>Category</Th>
                        <Th align="right">QTY</Th>
                        <Th>Unit</Th>
                        <Th align="right">Rate</Th>
                        <Th align="right">Taxable</Th>
                        <Th align="right">GST</Th>
                        <Th align="right" className="pr-6">Total</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleLines.map((line) => (
                        <tr
                          key={line.id}
                          // Separator sits on the cells: with border-separate a
                          // border on <tr> itself wouldn't paint.
                          className="transition-colors hover:bg-white/[0.03] [&>td]:border-b [&>td]:border-white/[0.06] last:[&>td]:border-0"
                        >
                          <td className="py-5 pl-6 pr-4 text-[13.5px] font-medium text-white">
                            <span className="block truncate">{line.label}</span>
                          </td>
                          <td className="py-5 px-4 text-[13.5px] capitalize text-[#C9A24D]">
                            {line.category || "—"}
                          </td>
                          {/* Read-only: the backend exposes GET only here, so
                            there's nothing to persist an edit to yet. */}
                          <Td className="text-[#4ADE80]">{qty(line.quantity)}</Td>
                          <td className="py-5 px-4 text-[13.5px] text-white/75">{line.unit || "—"}</td>
                          <Td className="text-white/85">{inr(line.unitRate)}</Td>
                          <Td className="text-white/85">{inr(line.taxable)}</Td>
                          <Td className="text-white/85">{inr(line.gst)}</Td>
                          <Td className="pr-6 font-semibold text-white">{inr(line.total)}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* ── 3. EXECUTIVE FINANCIAL SIDEBAR (RIGHT) ──────────────────────── */}
          <div className="w-full lg:w-[400px] shrink-0 space-y-6 sticky top-[130px]">

            {/* Main Financial Breakdown Card */}
            <div className="bg-[#121214] border border-[#C9923B]/80 rounded-[32px] p-7 text-white shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)] relative overflow-hidden">
              {/* Ambient background glow */}
              <div className="absolute -top-20 -right-20 size-64 bg-[#C9923B] rounded-full blur-[80px] opacity-20 pointer-events-none" />
              <div className="absolute -bottom-20 -left-20 size-64 bg-[#D4A34A] rounded-full blur-[80px] opacity-10 pointer-events-none" />

              <div className="relative z-10">
                <div className="mb-6">
                  <p className="text-[34px] font-serif font-medium leading-none tracking-tight mb-3 text-[#E3C077]">
                    {inr(grandTotal)}
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <span className="bg-[#241E12] border border-[#C9923B]/50 text-[#C9A24D] text-[12px] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 shrink-0">
                      <ArrowDownRight className="size-3" /> {inr(gst)} GST
                    </span>
                    <span className="text-[12px] text-white/50 text-right">
                      {lines.length === 0 ? "No lines item yet" : `${lines.length} line items`}
                    </span>
                  </div>
                </div>

                {/* Hairline separates the headline figure from its breakdown.
                  Only fields the payload actually reports: the subtotal and the
                  three GST components. CGST/SGST and IGST are mutually exclusive
                  in practice, so each row is hidden when its value is zero. */}
                <div className="border-t border-white/[0.07] pt-5 space-y-5 mb-6">
                  <BreakdownRow label="Base material" value={inr(subtotal)} />
                  {cgst > 0 && <BreakdownRow label="CGST" value={inr(cgst)} />}
                  {sgst > 0 && <BreakdownRow label="SGST" value={inr(sgst)} />}
                  {igst > 0 && <BreakdownRow label="IGST" value={inr(igst)} />}
                  <BreakdownRow
                    label={gstRate > 0 ? `GST (${Math.round(gstRate * 100)}%)` : "GST"}
                    value={inr(gst)}
                  />
                  <BreakdownRow label="Grand total" value={inr(grandTotal)} />
                </div>

                {/* Share of the estimate that is materials, the remainder being
                  GST. No budget figure exists upstream, so this reports
                  composition rather than utilisation. */}
                <div className="border-t border-white/[0.07] pt-5 space-y-2.5">
                  <div className="flex justify-between items-baseline gap-3">
                    <span className="font-serif text-[14px] text-[#C9A24D]">Material shares</span>
                    <span className="font-serif text-[14px] text-[#C9A24D]">
                      {grandTotal > 0
                        ? `${Math.round((subtotal / grandTotal) * 100)}%`
                        : "--"}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000 bg-gradient-to-r from-[#D4A34A] to-[#FCD34D]"
                      style={{
                        width: grandTotal > 0
                          ? `${Math.min((subtotal / grandTotal) * 100, 100)}%`
                          : "0%",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* The newest estimate: what's been proposed, and the two actions the
          client can take on it. Same glow and border as the hero card, so it
          reads as a peer section. */}
        <section className="relative overflow-hidden rounded-3xl border border-[#C9923B]/80 bg-[#121214] p-4 sm:p-6 md:p-8 shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
          {/* Ambient corner glows, matching the financial card in the sidebar. */}
          <div className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-[#C9923B] opacity-20 blur-[80px]" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 size-64 rounded-full bg-[#D4A34A] opacity-10 blur-[80px]" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <span className="text-[#C9A24D]">
                <Calculator className="size-[18px]" strokeWidth={1.75} />
              </span>
              <h2 className="font-[Canela,serif] text-[19px] font-bold text-white!">
                BOQ estimator
              </h2>
            </div>

            {!current ? (
              <p className="mt-5 text-[13px] text-white/45">
                No estimate has been prepared for this project yet.
              </p>
            ) : (
              <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#0D0C0B] p-5">
                {/* Version and status lead: which estimate this is, and whether
                  it's still under negotiation. */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-baseline gap-3">
                    {/* Inline colour: .dashboard-portal h3 in globals sets a dark
                      ink that outranks the utility class. */}
                    <h3
                      className="font-[Canela,serif] text-[22px] font-bold"
                      style={{ color: "#FFFFFF" }}
                    >
                      {current.version !== undefined ? `Version ${current.version}` : "Latest estimate"}
                    </h3>
                    <span className="text-[13px] text-white/40">Latest</span>
                  </div>

                  {/* Approve or send back, right-aligned against the version on
                    the left. Renders nothing once approved or without the
                    estimate:approve permission. */}
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <EstimateApproval bare estimate={current} />
                  </div>
                </div>

                {/* This estimate's own figures — from its detail payload, then
                  its list row. Never the project BOQ behind it: those are a
                  different document, and borrowing them would caption the
                  draft with someone else's totals. */}
                <dl className="mt-5 flex flex-wrap items-start gap-x-10 gap-y-4 border-t border-white/[0.07] pl-8 pt-5">
                  <SummaryFigure
                    label="Items"
                    value={String(draft?.items.length ?? current.itemCount ?? 0)}
                  />
                  <SummaryFigure
                    label="Sub total"
                    value={inr(draft?.totals?.subtotal ?? current.subtotal ?? 0)}
                  />
                  {/* CGST/SGST and IGST are mutually exclusive — each shown only
                    when the estimate reports it. */}
                  {!!draft?.totals?.cgst && (
                    <SummaryFigure label="CGST" value={inr(draft.totals.cgst)} />
                  )}
                  {!!draft?.totals?.sgst && (
                    <SummaryFigure label="SGST" value={inr(draft.totals.sgst)} />
                  )}
                  {!!draft?.totals?.igst && (
                    <SummaryFigure label="IGST" value={inr(draft.totals.igst)} />
                  )}
                  <SummaryFigure
                    label="Total GST"
                    value={inr(draft?.totals?.gst ?? current.gst ?? 0)}
                  />
                  <SummaryFigure
                    label="Grand total"
                    value={inr(
                      draft?.totals?.grandTotal ?? draft?.grandTotal ?? current.grandTotal ?? 0,
                    )}
                    gold
                  />
                  {current.approvedAt && (
                    <SummaryFigure label="Approved" value={shortDate(current.approvedAt)} />
                  )}
                  {current.createdAt && (
                    <SummaryFigure label="Created" value={shortDate(current.createdAt)} />
                  )}
                </dl>

              {(draft?.sourceType === "PLANNER" || current.sourceType === "PLANNER") && (
                <div className="mt-5 grid gap-4 border-t border-white/[0.07] pt-5 lg:grid-cols-3">
                  <div className="rounded-xl border border-[#C9A24D]/25 bg-[#C9A24D]/[0.05] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#C9A24D]">Cost range</p>
                    <p className="mt-2 text-[15px] font-semibold text-white">
                      {inr(draft?.costLowInr ?? current.costLowInr ?? 0)} – {inr(draft?.costHighInr ?? current.costHighInr ?? 0)}
                    </p>
                    <p className="mt-1 text-[11px] text-white/40">Before document-level tax; subject to verification.</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">Calculation confidence</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-white/65">
                      {Object.entries(draft?.confidenceSummary ?? current.confidenceSummary ?? {}).map(([label, count]) => (
                        <span key={label} className="rounded-full bg-white/[0.06] px-2.5 py-1">{label}: {String(count)}</span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">Rate basis</p>
                    <p className="mt-2 text-[12px] text-white/65">{draft?.rateBookVersion ?? current.rateBookVersion ?? "Provisional rate book"}</p>
                    <p className="mt-1 text-[11px] text-white/40">Revision {draft?.designRevision ?? current.designRevision ?? "—"}</p>
                  </div>
                  <div className="lg:col-span-3 rounded-xl border border-[#FB923C]/25 bg-[#FB923C]/[0.04] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#FB923C]">Assumptions and exclusions</p>
                    <p className="mt-2 text-[12px] leading-relaxed text-white/60">
                      {Object.entries(draft?.assumptions ?? current.assumptions ?? {}).map(([key, value]) => `${key}: ${String(value)}`).join(" · ")}
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-white/45">
                      {(draft?.exclusions ?? current.exclusions ?? []).map((exclusion: string) => <li key={exclusion}>{exclusion}</li>)}
                    </ul>
                  </div>
                </div>
              )}

              {/* The estimate's own lines, with the full rate build-up the
                  summary above only totals. Read-only — the client acts through
                  the approval card, not here. The detail endpoint is only
                  queried for a draft, so an approved estimate shows figures
                  alone. */}
                {draft && draft.items.length > 0 && (
                  <div className="mt-5 border-t border-white/[0.07] pt-5">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[900px] border-separate border-spacing-0">
                        <thead>
                          <tr className="bg-[#131313] text-left text-[11.5px] text-[#C9A24D] [&>th:first-child]:rounded-tl-xl [&>th:last-child]:rounded-tr-xl">
                            {["Item", "Category", "Unit", "Qty", "Rate", "Base",
                              "Wastage", "Margin", "Discount", "Taxable"].map((c) => (
                                <th key={c} className="px-4 py-3.5 font-semibold whitespace-nowrap">{c}</th>
                              ))}
                          </tr>
                        </thead>
                        <tbody>
                          {draft.items.map((item, i) => (
                            <tr
                              key={item.id ?? i}
                              // Fill and separator sit on the cells: with
                              // border-separate neither paints on the row.
                              className="text-[12.5px] text-white/75 [&>td]:bg-[#1C1C1C] [&>td]:border-b [&>td]:border-white/[0.05] last:[&>td]:border-0 last:[&>td:first-child]:rounded-bl-xl last:[&>td:last-child]:rounded-br-xl"
                            >
                              <td className="px-4 py-3.5 font-medium text-white">{item.material}</td>
                              <td className="px-4 py-3.5 capitalize whitespace-nowrap">{item.category}</td>
                              <td className="px-4 py-3.5 whitespace-nowrap">{item.unit}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{qty(item.quantity)}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{inr(item.unitRateInr)}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{inr(item.baseInr)}</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.wastagePercent}%</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.marginPercent}%</td>
                              <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{item.discountPercent}%</td>
                              <td className="px-4 py-3.5 font-semibold tabular-nums whitespace-nowrap text-white">
                                {inr(item.taxableInr ?? item.totalInr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </section>

      </div>

    </div>
  );
}

// --- SUB COMPONENTS ---

// Day and month over the year, so the two dates in the summary stay short.
function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// One figure from the estimate summary, label over value.
function SummaryFigure({ label, value, gold }: {
  label: string; value: string; gold?: boolean;
}) {
  return (
    <div className="flex min-w-[86px] flex-1 flex-col gap-1.5">
      <dt className="font-[Canela,serif] text-[12.5px] text-white/35">{label}</dt>
      <dd className={`text-[14px] font-semibold tabular-nums ${gold ? "text-[#C9A24D]" : "text-white"}`}>
        {value}
      </dd>
    </div>
  );
}

function Th({ children, align, className = "" }: {
  children: React.ReactNode; align?: "right"; className?: string;
}) {
  return (
    <th
      className={`py-3.5 px-4 text-[11px] font-bold uppercase tracking-widest text-[#C9A24D] ${align === "right" ? "text-right" : "text-left"
        } ${className}`}
    >
      {children}
    </th>
  );
}

// Figures are right-aligned so decimal places line up down the column.
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={`py-4 px-4 text-right text-[13.5px] font-mono tabular-nums whitespace-nowrap ${className}`}>
      {children}
    </td>
  );
}

function BreakdownRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[13px]">
      <span className="text-white/75 font-medium">{label}</span>
      <span className="text-white font-medium tracking-tight shrink-0">{value}</span>
    </div>
  )
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  Loader2,
  Search,
  Eye,
  RotateCcw,
  X,
  CreditCard,
  ReceiptText,
  CircleDollarSign,
} from "lucide-react";
import { fetchProjectBoq, type BoqLine, type BoqTotals } from "@/lib/projects";
import { TabSection } from "./shared";
import { money, num } from "./boq-form";
import ViewBoqLineModal from "./ViewBoqLineModal";

const COLUMNS = [
  "Material",
  "Category",
  "HSN/SAC",
  "Unit",
  "Qty",
  "Rate",
  "Base Amount",
  "Total Cost",
  "Actions",
];

export default function MaterialsTab({ projectId }: { projectId: string }) {
  const [lines, setLines] = useState<BoqLine[]>([]);
  const [totals, setTotals] = useState<BoqTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<BoqLine | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchProjectBoq(projectId)
      .then((boq) => {
        if (active) {
          setLines(boq.lines);
          setTotals(boq.totals);
        }
      })
      .catch((e: unknown) => {
        if (active) {
          setError(e instanceof Error ? e.message : "Couldn't load materials");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [projectId, reloadKey]);

  const filteredLines = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((l) =>
      l.material.toLowerCase().includes(q) ||
      l.category.toLowerCase().includes(q) ||
      (l.hsnSac && l.hsnSac.toLowerCase().includes(q))
    );
  }, [lines, search]);

  return (
    <div className="flex flex-col gap-5">
      {/* 5 KPI Cards Row */}
      {totals && <KpiRow totals={totals} lines={lines} />}

      <TabSection
        title="Materials"
        icon={<Package className="size-4" strokeWidth={1.75} />}
        action={
          <div className="flex items-center gap-3">
            <div className="group relative w-64 sm:w-80 md:w-96">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-4 text-white/35 transition-colors group-focus-within:text-[#C9A24D]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search materials by name, category, or code..."
                className="h-11 w-full rounded-full bg-[#161514] pl-11 pr-10 text-[12.5px] text-white placeholder:text-white/40 outline-none transition-colors focus:bg-[#1B1A19]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-full text-white/45 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                reload();
              }}
              disabled={!search && !loading}
              title="Reset search"
              aria-label="Reset search"
              className="grid size-11 shrink-0 place-items-center rounded-full border border-white/[0.09] bg-[#141414] text-[#F04438] transition-colors hover:border-[#F04438]/40 hover:bg-[#F04438]/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.09] disabled:hover:bg-[#141414] cursor-pointer"
            >
              <RotateCcw className={`size-4 ${loading ? "animate-spin" : ""}`} strokeWidth={2} />
            </button>
          </div>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-14 text-center text-[13px] text-white/45">
            <Loader2 className="size-4 animate-spin text-[#C9A24D]" />
            <span>Loading materials…</span>
          </div>
        ) : error ? (
          <div className="px-5 py-14 text-center text-[13px] text-[#F04438]">
            {error}
          </div>
        ) : lines.length === 0 ? (
          <div className="px-5 py-14 text-center text-[13px] text-white/45">
            No materials have been added to this project yet.
          </div>
        ) : filteredLines.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-white/45">
            No materials match your search.
          </div>
        ) : (
          <div className="p-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] overflow-hidden rounded-xl">
                <thead>
                  <tr className="bg-[#171614] text-left text-[12px] text-[#C9A24D]">
                    {COLUMNS.map((col) => (
                      <th key={col} className="px-4 py-3.5 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLines.map((line, i) => {
                    const taxable = line.taxableInr ?? line.totalInr;
                    return (
                      <tr
                        key={line.id ?? `${line.material}-${i}`}
                        className="border-b border-white/[0.05] text-[13px] text-white/75 transition-colors last:border-0 hover:bg-[#141312]"
                      >
                        <td className="px-4 py-4 font-medium text-white whitespace-nowrap">
                          {line.material}
                        </td>
                        <td className="px-4 py-4 capitalize whitespace-nowrap">
                          {line.category}
                        </td>
                        <td className="px-4 py-4 tabular-nums whitespace-nowrap">
                          {line.hsnSac ?? "-"}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          {line.unit}
                        </td>
                        <td className="px-4 py-4 tabular-nums whitespace-nowrap">
                          {num(line.quantity)}
                        </td>
                        <td className="px-4 py-4 tabular-nums whitespace-nowrap">
                          {money(line.unitRateInr)}
                        </td>
                        <td className="px-4 py-4 tabular-nums whitespace-nowrap">
                          {money(line.baseInr)}
                        </td>
                        <td className="px-4 py-4 font-semibold tabular-nums text-white whitespace-nowrap">
                          {money(taxable)}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setViewing(line)}
                            aria-label={`View ${line.material}`}
                            className="text-[#3B82F6] hover:text-[#60A5FA] transition-colors cursor-pointer"
                            title="View details"
                          >
                            <Eye className="size-4" strokeWidth={1.75} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {viewing && (
          <ViewBoqLineModal
            open={viewing !== null}
            line={viewing}
            onClose={() => setViewing(null)}
          />
        )}
      </TabSection>
    </div>
  );
}

function KpiRow({ totals, lines }: { totals: BoqTotals; lines: BoqLine[] }) {
  const margin = lines.reduce((sum, l) => sum + l.marginInr, 0);
  const tiles = [
    { label: "BOQ Lines", value: String(lines.length), icon: CreditCard },
    { label: "Sub total", value: money(totals.subtotal), icon: CreditCard },
    { label: "Total GST", value: money(totals.gst), icon: ReceiptText },
    { label: "Margin impact", value: money(margin), icon: CircleDollarSign },
    { label: "Grand total", value: money(totals.grandTotal), icon: CircleDollarSign },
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
  label: string;
  value: string;
  icon: typeof CircleDollarSign;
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

import type { ReactNode } from "react";
import type { BoqLine, BoqTotals } from "@/lib/projects";
import { summarizeBoqMaterials } from "@/lib/boq-analysis";
import { money, num } from "./boq-form";

export default function BoqAnalysis({
  section,
  lines,
  totals,
}: {
  section: string;
  lines: BoqLine[];
  totals: BoqTotals | null;
}) {
  if (section === "material")
    return (
      <AnalysisTable
        title="Material summary"
        columns={[
          "Material",
          "Unit",
          "Lines",
          "Ordered quantity",
          "With wastage",
          "Taxable amount",
        ]}
        rows={summarizeBoqMaterials(lines).map((row) => [
          row.material,
          row.unit,
          row.lines,
          num(row.quantity),
          num(row.effectiveQuantity),
          money(row.taxableInr),
        ])}
      />
    );
  if (section === "rate")
    return (
      <div>
        <p className="px-5 pt-5 text-sm text-white/60">
          Recorded rates and calculated amounts for each BOQ line. These are
          saved estimates, not live market prices.
        </p>
        <AnalysisTable
          title="Rate analysis"
          columns={[
            "Material",
            "Unit",
            "Ordered quantity",
            "With wastage",
            "Unit rate",
            "Base amount",
            "Taxable amount",
          ]}
          rows={lines.map((line) => [
            line.material,
            line.unit,
            num(line.quantity),
            num(line.effectiveQuantity),
            money(line.unitRateInr),
            money(line.baseInr),
            money(line.taxableInr ?? line.totalInr),
          ])}
        />
      </div>
    );
  if (section === "wastage")
    return (
      <AnalysisTable
        title="Wastage and margin"
        columns={[
          "Material",
          "Unit",
          "Extra quantity",
          "Wastage %",
          "Margin %",
          "Margin amount",
          "Discount %",
          "Discount amount",
          "Taxable amount",
        ]}
        rows={lines.map((line) => [
          line.material,
          line.unit,
          num(line.effectiveQuantity - line.quantity),
          `${line.wastagePercent}%`,
          `${line.marginPercent}%`,
          money(line.marginInr),
          `${line.discountPercent}%`,
          money(line.discountInr),
          money(line.taxableInr ?? line.totalInr),
        ])}
      />
    );
  return (
    <section aria-label="Tax details" className="space-y-4 p-5">
      <p className="text-sm text-white/60">
        Tax figures are the backend's calculated document totals. Individual
        line tax allocations are not supplied by the API.
      </p>
      {totals ? (
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[
            ["Taxable subtotal", totals.subtotal],
            ["CGST", totals.cgst],
            ["SGST", totals.sgst],
            ["IGST", totals.igst],
            ["Total GST", totals.gst],
            ["Grand total", totals.grandTotal],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/10 p-3">
              <dt className="text-sm text-white/60">{label}</dt>
              <dd className="mt-2 font-semibold text-white">
                {money(Number(value))}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p role="status">Tax totals are unavailable for this BOQ.</p>
      )}
      <AnalysisTable
        title="Recorded HSN and SAC codes"
        columns={["Material", "HSN / SAC", "Taxable amount"]}
        rows={lines.map((line) => [
          line.material,
          line.hsnSac ?? "Not recorded",
          money(line.taxableInr ?? line.totalInr),
        ])}
      />
    </section>
  );
}

function AnalysisTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto p-5">
      <table
        aria-label={title}
        className="w-full text-left text-sm text-white/80"
      >
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                scope="col"
                key={column}
                className="whitespace-nowrap border-b border-white/10 p-3 font-medium text-[#C9A24D]"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((value, col) => (
                <td
                  key={columns[col]}
                  className="whitespace-nowrap border-b border-white/5 p-3 tabular-nums"
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

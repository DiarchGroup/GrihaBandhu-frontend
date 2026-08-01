"use client";

import { Package, Plus } from "lucide-react";
import { inr, type MaterialLine } from "./data";
import { TabSection, GoldButton } from "./shared";

export default function MaterialsTab({ materials }: { materials: MaterialLine[] }) {
  const orderedValue = materials.reduce((sum, m) => sum + m.ordered * m.rateInr, 0);
  const deliveredValue = materials.reduce((sum, m) => sum + m.delivered * m.rateInr, 0);
  const pendingLines = materials.filter((m) => m.delivered < m.ordered).length;

  return (
    <TabSection
      title="Materials"
      icon={<Package className="size-4" strokeWidth={1.75} />}
      action={
        <GoldButton onClick={() => alert("Add material — wire this to your procurement service.")}>
          <Plus className="size-3.5" strokeWidth={2} /> Add material
        </GoldButton>
      }
    >
      <div className="grid grid-cols-1 gap-3 px-5 sm:grid-cols-3">
        <Summary label="Ordered value" value={inr(orderedValue)} />
        <Summary label="Delivered value" value={inr(deliveredValue)} />
        <Summary label="Awaiting delivery" value={`${pendingLines} of ${materials.length} lines`} />
      </div>

      <div className="mt-4 overflow-x-auto px-5 pb-5">
        <table className="w-full min-w-[720px] border-separate border-spacing-y-2">
          <thead>
            <tr className="text-left text-[11.5px] uppercase tracking-wide text-white/40">
              <th className="px-4 pb-1 font-semibold">Material</th>
              <th className="px-4 pb-1 font-semibold">Ordered</th>
              <th className="px-4 pb-1 font-semibold">Delivered</th>
              <th className="px-4 pb-1 font-semibold">Consumed</th>
              <th className="px-4 pb-1 font-semibold">Rate</th>
              <th className="px-4 pb-1 font-semibold">Delivery</th>
            </tr>
          </thead>
          <tbody>
            {materials.map((m, i) => (
              <MaterialRow key={i} material={m} />
            ))}
          </tbody>
        </table>
      </div>
    </TabSection>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#131211] px-4 py-3.5">
      <p className="text-[12px] text-white/50">{label}</p>
      <p className="mt-1 font-[Canela,serif] text-[16px] font-bold text-white!">{value}</p>
    </div>
  );
}

function MaterialRow({ material: m }: { material: MaterialLine }) {
  const pct = m.ordered ? Math.round((m.delivered / m.ordered) * 100) : 0;
  const bar = pct >= 100 ? "bg-[#22C55E]" : pct > 0 ? "bg-[#C9A24D]" : "bg-white/20";
  const fmt = (n: number) => `${n.toLocaleString("en-IN")} ${m.unit}`;

  return (
    <tr className="bg-[#131211] transition-colors hover:bg-[#171615]">
      <td className="rounded-l-xl border-y border-l border-white/[0.07] px-4 py-3">
        <p className="text-[13.5px] font-bold text-white">{m.name}</p>
      </td>
      <td className="border-y border-white/[0.07] px-4 py-3 text-[12.5px] text-white/70">{fmt(m.ordered)}</td>
      <td className="border-y border-white/[0.07] px-4 py-3 text-[12.5px] text-white/70">{fmt(m.delivered)}</td>
      <td className="border-y border-white/[0.07] px-4 py-3 text-[12.5px] text-white/70">{fmt(m.consumed)}</td>
      <td className="border-y border-white/[0.07] px-4 py-3 text-[12.5px] text-white/70">
        {inr(m.rateInr)}/{m.unit}
      </td>
      <td className="rounded-r-xl border-y border-r border-white/[0.07] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
            <span className={`block h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
          </span>
          <span className="text-[11.5px] font-semibold tabular-nums text-white/55">{pct}%</span>
        </div>
      </td>
    </tr>
  );
}

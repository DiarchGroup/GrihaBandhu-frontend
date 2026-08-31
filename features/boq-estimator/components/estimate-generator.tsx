"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Loader2, X } from "lucide-react";
import type { PlannerPlan } from "@/features/ai-planner/lib/api";
import type { PlannerAnswers } from "@/features/ai-planner/lib/planner-machine";
import {
  generatePlannerEstimate,
  type PlannerEstimateInput,
} from "../lib/estimate-api";
import { plannerDesignRevision } from "../lib/planner-design-revision";

function dimensions(value: string | undefined) {
  const match = value?.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(ft|feet|m|metres?|meters?)?/i);
  if (!match) return null;
  return {
    length: Number(match[1]),
    width: Number(match[2]),
    unit: /^m/i.test(match[3] ?? "") ? ("m" as const) : ("ft" as const),
  };
}

function defaultFloors(plan: PlannerPlan, unit: "ft" | "m") {
  return plan.floors.map((label) => {
    const rooms = plan.rooms
      .filter((room) => room.floor === label)
      .map((room) => {
        const parsed = dimensions(room.size);
        if (!parsed) return null;
        const factor = parsed.unit === unit ? 1 : parsed.unit === "ft" ? 0.3048 : 3.28084;
        return {
          name: room.name,
          length: Number((parsed.length * factor).toFixed(3)),
          width: Number((parsed.width * factor).toFixed(3)),
        };
      })
      .filter((room): room is NonNullable<typeof room> => room !== null);
    return {
      label,
      builtUpArea: rooms.length
        ? Number(rooms.reduce((sum, room) => sum + room.length * room.width, 0).toFixed(2))
        : 0,
      rooms,
    };
  });
}

const inputClass =
  "h-10 w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3 text-[13px] text-white outline-none focus:border-[#C9A24D]/70";

export function EstimateGenerator({
  projectId,
  sessionId,
  plan,
  answers,
  projectLocation,
  onMessage,
}: {
  projectId: string;
  sessionId: string | null;
  plan: PlannerPlan;
  answers: PlannerAnswers;
  projectLocation: string;
  onMessage: (message: string) => void;
}) {
  const router = useRouter();
  const parsedPlot = useMemo(() => dimensions(answers.plotSize), [answers.plotSize]);
  const unit = parsedPlot?.unit ?? "ft";
  const initialFloors = useMemo(() => defaultFloors(plan, unit), [plan, unit]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    plotWidth: parsedPlot?.length ?? 0,
    plotDepth: parsedPlot?.width ?? 0,
    dimensionUnit: unit,
    projectLocation,
    floorHeightM: 3,
    structuralSystem: "RCC_FRAME" as "RCC_FRAME" | "LOAD_BEARING",
    externalWallMaterial: "AAC block",
    externalWallThicknessMm: 200,
    internalWallMaterial: "AAC block",
    internalWallThicknessMm: 100,
    finishTier: "STANDARD" as "STANDARD" | "ECONOMY" | "PREMIUM",
    floors: initialFloors,
  });

  function numberField(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: Number(value) }));
  }

  async function submit() {
    if (!sessionId) return setError("This plan has no saved planner session.");
    if (!form.plotWidth || !form.plotDepth || form.floors.some((floor) => !floor.builtUpArea)) {
      return setError("Confirm the plot and a built-up area for every floor.");
    }
    setBusy(true);
    setError(null);
    try {
      const payload: PlannerEstimateInput = {
        ...form,
        plannerSessionId: sessionId,
        designRevision: await plannerDesignRevision(sessionId, plan),
        floors: form.floors.map((floor) => ({
          label: floor.label,
          builtUpArea: floor.builtUpArea,
          rooms: floor.rooms.length ? floor.rooms : undefined,
        })),
      };
      await generatePlannerEstimate(projectId, payload);
      setOpen(false);
      onMessage("Preliminary estimate generated. It is awaiting admin verification.");
      router.push("/boq");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn't generate the estimate");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-[#22C55E] px-5 py-2 text-[13px] font-bold text-[#04210F] transition-colors hover:bg-[#16A34A]"
      >
        <Calculator className="size-4" /> Generate material estimate
      </button>

      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#C9A24D]/45 bg-[#121214] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-[Canela,serif] text-xl font-bold text-white">Confirm estimate inputs</h2>
                <p className="mt-1 text-[13px] text-white/55">
                  Quantities come from these confirmed measurements—not the rendered image.
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-white/50 hover:text-white">
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <Field label="Plot width"><input className={inputClass} type="number" min="1" value={form.plotWidth || ""} onChange={(e) => numberField("plotWidth", e.target.value)} /></Field>
              <Field label="Plot depth"><input className={inputClass} type="number" min="1" value={form.plotDepth || ""} onChange={(e) => numberField("plotDepth", e.target.value)} /></Field>
              <Field label="Dimension unit"><select className={inputClass} value={form.dimensionUnit} onChange={(e) => setForm((v) => ({ ...v, dimensionUnit: e.target.value as "ft" | "m" }))}><option value="ft">Feet</option><option value="m">Metres</option></select></Field>
              <Field label="Project location"><input className={inputClass} value={form.projectLocation} onChange={(e) => setForm((v) => ({ ...v, projectLocation: e.target.value }))} /></Field>
              <Field label="Floor height (m)"><input className={inputClass} type="number" min="2" max="6" step="0.1" value={form.floorHeightM} onChange={(e) => numberField("floorHeightM", e.target.value)} /></Field>
              <Field label="Structural system"><select className={inputClass} value={form.structuralSystem} onChange={(e) => setForm((v) => ({ ...v, structuralSystem: e.target.value as typeof v.structuralSystem }))}><option value="RCC_FRAME">RCC frame</option><option value="LOAD_BEARING">Load bearing</option></select></Field>
              <Field label="External wall"><input className={inputClass} value={form.externalWallMaterial} onChange={(e) => setForm((v) => ({ ...v, externalWallMaterial: e.target.value }))} /></Field>
              <Field label="External thickness (mm)"><input className={inputClass} type="number" min="75" value={form.externalWallThicknessMm} onChange={(e) => numberField("externalWallThicknessMm", e.target.value)} /></Field>
              <Field label="Internal wall"><input className={inputClass} value={form.internalWallMaterial} onChange={(e) => setForm((v) => ({ ...v, internalWallMaterial: e.target.value }))} /></Field>
              <Field label="Internal thickness (mm)"><input className={inputClass} type="number" min="75" value={form.internalWallThicknessMm} onChange={(e) => numberField("internalWallThicknessMm", e.target.value)} /></Field>
              <Field label="Finish tier"><select className={inputClass} value={form.finishTier} onChange={(e) => setForm((v) => ({ ...v, finishTier: e.target.value as typeof v.finishTier }))}><option value="ECONOMY">Economy</option><option value="STANDARD">Standard</option><option value="PREMIUM">Premium</option></select></Field>
            </div>

            <div className="mt-6 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#C9A24D]">Built-up area per floor ({form.dimensionUnit}²)</p>
              {form.floors.map((floor, index) => (
                <label key={floor.label} className="flex items-center justify-between gap-4 rounded-xl border border-white/8 bg-black/20 px-4 py-3 text-[13px] text-white/70">
                  <span>{floor.label}</span>
                  <input className={`${inputClass} w-36`} type="number" min="1" value={floor.builtUpArea || ""} onChange={(e) => setForm((current) => ({ ...current, floors: current.floors.map((item, i) => i === index ? { ...item, builtUpArea: Number(e.target.value) } : item) }))} />
                </label>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-[#FB923C]/30 bg-[#FB923C]/[0.06] px-4 py-3 text-[12px] leading-relaxed text-white/60">
              Foundation, reinforcement detailing, service routing, labour, equipment, preliminaries and external works remain provisional until a QS reviews supporting drawings and local rates.
            </div>
            {error && <p className="mt-4 text-[13px] text-[#F87171]">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={busy} className="rounded-full px-5 py-2 text-[13px] font-semibold text-white/60 hover:text-white">Cancel</button>
              <button type="button" onClick={submit} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#C9A24D] px-6 py-2 text-[13px] font-bold text-black disabled:opacity-50">
                {busy && <Loader2 className="size-4 animate-spin" />} Generate preliminary estimate
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="space-y-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/45"><span>{label}</span>{children}</label>;
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ClipboardList, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ComboField from "@/components/ui/combo-field";
import { addBoqLine, type NewBoqLinePayload } from "@/lib/projects";
import {
  categoryLabel, fetchMaterials,
  type MaterialRow,
} from "@/app/(orgadmin)/orgadmin-materials/_components/materials-data";
import ProjectFormIllustration from "../ProjectFormIllustration";
import { Field, percentOk } from "./boq-form";

export default function AddBoqLineModal({
  open, projectId, onClose, onCreated,
}: {
  open: boolean;
  projectId: string;
  onClose: () => void;
  // Refetches the BOQ so the new line shows in the table.
  onCreated?: () => void;
}) {
  const [materialId, setMaterialId] = useState("");
  const [quantity, setQuantity] = useState("");
  // Optional, bounded 0-100. Left blank they're omitted from the payload so the
  // backend applies its own defaults rather than being pinned to 0.
  const [wastagePercent, setWastagePercent] = useState("");
  const [marginPercent, setMarginPercent] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The catalogue backs the material picker: the DTO still takes an id, but the
  // user shouldn't have to know it.
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState<string | null>(null);
  // Focus now lands on Quantity — the material picker is a button, and opening
  // its listbox on mount would cover the rest of the form.
  const firstFieldRef = useRef<HTMLInputElement>(null);
  // Rendered into document.body, escaping .dashboard-portal — its persisted
  // animation transform would otherwise make `fixed` resolve to it rather than
  // the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setMaterialId("");
    setQuantity("");
    setWastagePercent("");
    setMarginPercent("");
    setDiscountPercent("");
    setSubmitting(false);
    setError(null);
    const t = setTimeout(() => firstFieldRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open]);

  // Loaded on open rather than on mount: the modal lives in the BOQ tab and
  // would otherwise fetch the catalogue for everyone who never adds a line.
  useEffect(() => {
    if (!open) return;
    let active = true;
    setMaterialsLoading(true);
    setMaterialsError(null);
    fetchMaterials("all")
      .then((list) => { if (active) setMaterials(list); })
      .catch((err) => {
        if (!active) return;
        setMaterials([]);
        setMaterialsError(
          err instanceof Error ? err.message : "Couldn't load the material catalogue.",
        );
      })
      .finally(() => { if (active) setMaterialsLoading(false); });
    return () => { active = false; };
  }, [open]);

  // Escape closes, matching the overlay click — but not mid-submit, which would
  // orphan an in-flight POST.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  // Category disambiguates same-named entries across categories; the unit tells
  // the user what the quantity below is measured in.
  const materialOptions = useMemo(
    () =>
      materials
        .map((m) => {
          const parts = [m.category, m.unit].filter((p) => p && p !== "—");
          return {
            value: m.id,
            label: parts.length
              ? `${m.name} — ${parts.map((p, i) => (i === 0 ? categoryLabel(p) : p)).join(" · ")}`
              : m.name,
          };
        })
        .sort((a, b) => a.label.localeCompare(b.label)),
    [materials],
  );

  const selectedMaterial = materials.find((m) => m.id === materialId) ?? null;

  if (!open || !mounted) return null;

  const qty = Number(quantity);
  const isValid =
    materialId.trim() !== "" &&
    Number.isFinite(qty) && qty > 0 &&
    percentOk(wastagePercent) && percentOk(marginPercent) && percentOk(discountPercent);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting) return;
    setSubmitting(true);
    setError(null);

    // Blank percents are left out entirely — sending "" fails validation, and
    // sending 0 would override a default the backend may want to apply.
    const payload: NewBoqLinePayload = { materialId: materialId.trim(), quantity: qty };
    if (wastagePercent.trim() !== "") payload.wastagePercent = Number(wastagePercent);
    if (marginPercent.trim() !== "") payload.marginPercent = Number(marginPercent);
    if (discountPercent.trim() !== "") payload.discountPercent = Number(discountPercent);

    try {
      await addBoqLine(projectId, payload);
      setSubmitting(false);
      onCreated?.();
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Add BOQ line"
    >
      <div className="relative flex h-full max-h-full w-full max-w-[900px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] ring-1 ring-white/[0.07] sm:h-auto sm:rounded-3xl shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] animate-[fadeIn_0.15s_ease-out]">
        {/* Warm top-edge glow, matching the other admin modals. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] hover:bg-white/[0.06] hover:text-[#EDE7DE] transition-colors cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* no-scrollbar: the form still scrolls when it overflows, but without
              the default chrome bar, matching the other admin modals. */}
          <div className="no-scrollbar grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 pb-0 sm:p-5 sm:pb-0 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
            {/* Header + illustration share the left panel; hidden where the form needs the width. */}
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-6 py-7 lg:flex">
              <Heading />

              <div className="flex flex-1 flex-col items-center justify-center py-6">
                <ProjectFormIllustration className="w-full max-w-[190px]" />
                <h3 className="mt-9 text-center font-[Canela,serif] text-[19px] font-bold leading-tight text-[#C9A24D]">
                  Add to the estimate
                </h3>
                <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-white/75">
                  Pick a material and quantity — rates and totals are calculated for you.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 pr-12 lg:hidden">
                <Heading />
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
                {/* Type to search or pick a row; either way the DTO's materialId
                    is the option value, so the id is never typed.
                    strict: only a real catalogue row can be committed. */}
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <label className="text-[12.5px] font-medium text-white/85">
                    Material <span className="text-[#F04438]">*</span>
                  </label>
                  <ComboField
                    strict
                    clearable
                    value={materialId}
                    onChange={setMaterialId}
                    options={materialOptions}
                    ariaLabel="Material"
                    emptyLabel="No materials match your search"
                    disabled={materialsLoading || materialOptions.length === 0}
                    placeholder={
                      materialsLoading
                        ? "Loading materials…"
                        : materialOptions.length === 0
                          ? "No materials available"
                          : "Search by name, category or unit"
                    }
                  />
                  {materialsError ? (
                    <p className="text-[11.5px] leading-snug text-[#F87171]">{materialsError}</p>
                  ) : (
                    <p className="text-[11.5px] leading-snug text-white/45">
                      {selectedMaterial && selectedMaterial.rateInr > 0
                        ? `Catalogue rate ₹${selectedMaterial.rateInr.toLocaleString("en-IN")} / ${selectedMaterial.unit}.`
                        : "Type a name to search, or pick from the list."}
                    </p>
                  )}
                </div>

                {/* Rate and totals aren't asked for — the backend resolves them
                    from the material. */}
                <Field label="Quantity" required type="number" min={0}
                  inputRef={firstFieldRef} value={quantity} onChange={setQuantity}
                  placeholder="Eg:- 250"
                  hint={
                    selectedMaterial && selectedMaterial.unit !== "—"
                      ? `Measured in ${selectedMaterial.unit}.`
                      : undefined
                  } />

                <Field label="Wastage percent" type="number" min={0} max={100}
                  value={wastagePercent} onChange={setWastagePercent}
                  placeholder="Eg:- 5" />

                <Field label="Margin percent" type="number" min={0} max={100}
                  value={marginPercent} onChange={setMarginPercent}
                  placeholder="Eg:- 10" />

                <Field label="Discount percent" type="number" min={0} max={100}
                  value={discountPercent} onChange={setDiscountPercent}
                  placeholder="Eg:- 0" />
              </div>
            </div>
          </div>

          {/* Pinned outside the scroll area so the actions are never cropped.
              No flex-wrap: an error long enough to fill the row would otherwise
              push the buttons onto their own line and shift the actions. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-4 pb-5 pt-2 sm:px-5">
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F87171]">{error}</p>
            )}
            <div className="flex shrink-0 items-center gap-3">
              <Button
                type="button" variant="ghost"
                onClick={() => {
                  setMaterialId("");
                  setQuantity("");
                  setWastagePercent("");
                  setMarginPercent("");
                  setDiscountPercent("");
                }}
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#F04438] transition-colors hover:bg-[#282626] hover:text-[#F04438] disabled:opacity-50 cursor-pointer"
              >
                Clear
              </Button>
              <Button
                type="submit"
                disabled={!isValid || submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[22px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Add BOQ
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Heading() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
        <ClipboardList className="size-[21px]" strokeWidth={1.75} />
      </span>
      <div>
        <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
          BOQ Item
        </h2>
        <p className="mt-0.5 text-[12px] text-white/70!">Enter the line details</p>
      </div>
    </div>
  );
}

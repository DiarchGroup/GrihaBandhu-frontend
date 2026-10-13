"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ClipboardList, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateBoqLine, type BoqLine, type UpdateBoqLinePayload } from "@/lib/projects";
import ProjectFormIllustration from "../ProjectFormIllustration";
import { Field, percentOk } from "./boq-form";

export default function EditBoqLineModal({
  open, projectId, line, onClose, onSaved,
}: {
  open: boolean;
  projectId: string;
  // The row being edited. Its id is the PATCH target.
  line: BoqLine | null;
  onClose: () => void;
  // Refetches the BOQ so the edit shows in the table.
  onSaved?: () => void;
}) {
  const [quantity, setQuantity] = useState("");
  // Optional in the DTO, bounded 0-100. Prefilled from the line so an untouched
  // field round-trips its stored value rather than resetting it.
  const [wastagePercent, setWastagePercent] = useState("");
  const [marginPercent, setMarginPercent] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  // Rendered into document.body, escaping .dashboard-portal — its persisted
  // animation transform would otherwise make `fixed` resolve to it rather than
  // the viewport, pushing the dialog off-centre.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Reverts every field to the loaded line — used on open and by Reset.
  function resetForm(l: BoqLine) {
    setQuantity(String(l.quantity));
    setWastagePercent(String(l.wastagePercent));
    setMarginPercent(String(l.marginPercent));
    setDiscountPercent(String(l.discountPercent));
  }

  useEffect(() => {
    if (!open || !line) return;
    resetForm(line);
    setSubmitting(false);
    setError(null);
    const t = setTimeout(() => firstFieldRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open, line]);

  // Escape closes, matching the overlay click — but not mid-submit, which would
  // orphan an in-flight PATCH.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  // No id means no PATCH target; the caller disables Edit for those rows, and
  // bailing here keeps that from becoming a request to an undefined path.
  if (!open || !mounted || !line?.id) return null;
  const lineId = line.id;
  const loaded = line;

  const qty = Number(quantity);
  // Any of the four changing is enough to save; quantity always has to be valid,
  // since the DTO requires it even when it's the percents that moved.
  const dirty =
    qty !== loaded.quantity ||
    wastagePercent.trim() !== String(loaded.wastagePercent) ||
    marginPercent.trim() !== String(loaded.marginPercent) ||
    discountPercent.trim() !== String(loaded.discountPercent);
  const isValid =
    quantity.trim() !== "" && Number.isFinite(qty) && qty >= 0 &&
    percentOk(wastagePercent) && percentOk(marginPercent) && percentOk(discountPercent) &&
    dirty;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting) return;
    setSubmitting(true);
    setError(null);

    // quantity is required by the DTO, so it goes every time. A cleared percent
    // is left out rather than sent as 0, which would wipe the stored value.
    const payload: UpdateBoqLinePayload = { quantity: qty };
    if (wastagePercent.trim() !== "") payload.wastagePercent = Number(wastagePercent);
    if (marginPercent.trim() !== "") payload.marginPercent = Number(marginPercent);
    if (discountPercent.trim() !== "") payload.discountPercent = Number(discountPercent);

    try {
      await updateBoqLine(projectId, lineId, payload);
      setSubmitting(false);
      onSaved?.();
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
      aria-label="Edit BOQ line"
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
              <Heading material={loaded.material} />

              <div className="flex flex-1 flex-col items-center justify-center py-6">
                <ProjectFormIllustration className="w-full max-w-[190px]" />
                <h3 className="mt-9 text-center font-[Canela,serif] text-[19px] font-bold leading-tight text-[#C9A24D]">
                  Update the line
                </h3>
                <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-white/75">
                  Adjust the quantity or rate factors — totals are recalculated as soon as you save.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 pr-12 lg:hidden">
                <Heading material={loaded.material} />
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
                {/* The material itself isn't editable — only the quantity and
                    the rate adjustments the DTO accepts. */}
                <Field label="Quantity" required type="number" min={0}
                  inputRef={firstFieldRef} value={quantity} onChange={setQuantity}
                  placeholder="Eg:- 250"
                  hint={`Measured in ${loaded.unit}.`} />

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
                // Reverts to the loaded line — emptying the form would drop the
                // required quantity and leave Save stuck disabled.
                onClick={() => resetForm(loaded)}
                disabled={submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-[#F2D17D]/16 bg-[#1E1D1D] px-[22px] text-[14px] font-semibold text-[#F04438] transition-colors hover:bg-[#282626] hover:text-[#F04438] disabled:opacity-50 cursor-pointer"
              >
                Reset
              </Button>
              <Button
                type="submit"
                disabled={!isValid || submitting}
                className="h-[46px] gap-2.5 whitespace-nowrap rounded-[18px] border border-white/16 bg-[linear-gradient(360deg,#C09C5E_0.48%,#C18827_48.08%,#C09C5E_100%)] px-[22px] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Heading({ material }: { material: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
        <ClipboardList className="size-[21px]" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
          Edit BOQ Item
        </h2>
        <p className="mt-0.5 truncate text-[12px] text-white/70!">{material}</p>
      </div>
    </div>
  );
}

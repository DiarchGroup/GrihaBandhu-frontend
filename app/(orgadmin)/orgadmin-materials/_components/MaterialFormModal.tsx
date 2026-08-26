"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Package, X } from "lucide-react";
import SelectField from "@/components/ui/select-field";
import ProjectFormIllustration from "@/app/(orgadmin)/orgadmin-projects/_components/ProjectFormIllustration";
import {
  ITEM_TYPES, categoryLabel,
  type ItemType, type MaterialPayload, type MaterialRow,
} from "./materials-data";
import type { SupplierRow } from "./suppliers-data";
import {
  fetchGstRates, isCurrent, ratePercentLabel, type GstRateRow,
} from "./gst-data";

// `selected` isn't editable here, but the API requires it — carried through the
// form so editing preserves whatever the row already had.
const EMPTY = {
  name: "", category: "", unit: "", rate: "", selected: "no", description: "",
  itemType: "", hsnSac: "", supplierId: "",
};

// Exactly CreateMaterialDto's itemType enum. Values go up the wire uppercase;
// only the label is title-cased for the picker.
const ITEM_TYPE_OPTIONS = ITEM_TYPES.map((t) => ({
  value: t,
  label: t.charAt(0) + t.slice(1).toLowerCase(),
}));

type FormState = typeof EMPTY;

function toForm(m: MaterialRow): FormState {
  return {
    name: m.name,
    category: m.category === "—" ? "" : m.category,
    unit: m.unit === "—" ? "" : m.unit,
    // A stored 0 is a real value, so it seeds as "0" rather than blank — the
    // field is required now and must not silently look unfilled.
    rate: String(m.rateInr),
    selected: m.selected ? "yes" : "no",
    description: m.description ?? "",
    itemType: m.itemType ?? "",
    hsnSac: m.hsnSacCode ?? "",
    supplierId: m.supplierId ?? "",
  };
}

export default function MaterialFormModal({
  open, material, categories, suppliers, unitHints, onClose, onSubmit,
}: {
  open: boolean;
  /** null creates, a row edits it. */
  material: MaterialRow | null;
  /** Existing category slugs, offered as the pickable set. */
  categories: string[];
  /** The org's suppliers, for the supplier picker. */
  suppliers: SupplierRow[];
  /** category (lowercased) -> the unit its materials use. Drives the unit field. */
  unitHints: Record<string, string>;
  onClose: () => void;
  onSubmit: (payload: MaterialPayload) => Promise<void> | void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Portalling to document.body escapes .dashboard-portal, whose persisted
  // animation transform would make `fixed` resolve to it, not the viewport.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const editing = material !== null;

  // GET /api/v1/gst-rates — the HSN/SAC codes with a GST rate on record. Loaded
  // when the modal opens so the field offers real codes instead of free text
  // that has to match one exactly. Failure leaves the list empty and the field
  // falls back to a plain input, so a 403 can't block saving a material.
  const [gstRates, setGstRates] = useState<GstRateRow[]>([]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetchGstRates()
      .then((rows) => { if (active) setGstRates(rows); })
      .catch(() => { if (active) setGstRates([]); });
    return () => { active = false; };
  }, [open]);

  // One option per code, showing the rate that applies. Superseded entries are
  // dropped — a code accumulates history and only the open one is chargeable.
  const hsnOptions = useMemo(() => {
    const live = new Map<string, GstRateRow>();
    for (const r of gstRates) {
      if (!isCurrent(r) || r.hsnSacCode === "—") continue;
      live.set(r.hsnSacCode, r);
    }
    const rows = [...live.values()]
      .sort((a, b) => a.hsnSacCode.localeCompare(b.hsnSacCode))
      .map((r) => ({
        value: r.hsnSacCode,
        label: `${r.hsnSacCode} · ${ratePercentLabel(r.ratePercent)}`,
      }));
    // A material may already carry a code with no rate on record; keep it
    // selectable so opening the form can't silently clear it.
    const existing = material?.hsnSacCode;
    if (existing && !live.has(existing)) {
      rows.unshift({ value: existing, label: `${existing} · no rate on record` });
    }
    return rows;
  }, [gstRates, material]);
  // CreateMaterialDto requires name, category, unit and rateInr. UpdateMaterialDto
  // is a true partial — every field optional — so editing shows no asterisks and
  // an untouched field is simply not sent.
  const req = !editing;

  // Reset each time it opens, seeded from the row when editing.
  useEffect(() => {
    if (!open) return;
    setForm(material ? toForm(material) : EMPTY);
    setError(null);
    setSubmitting(false);
  }, [open, material]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // The row's own value is folded in: a pick-only list would otherwise blank out
  // a material whose category/unit is no longer in the catalogue.
  const categoryOptions = useMemo(
    () =>
      [...new Set([...categories, form.category].filter((c) => c && c !== "—"))]
        .map((c) => ({ value: c, label: categoryLabel(c) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [categories, form.category],
  );

  // "No supplier" is a real choice — it's how an assignment gets cleared. An id
  // that isn't in the list (deleted supplier, or the fetch failed) is kept as an
  // option so opening the form can't silently unassign it on save.
  const supplierOptions = useMemo(() => {
    const known = suppliers.some((s) => s.id === form.supplierId);
    return [
      { value: "", label: "No supplier" },
      ...(form.supplierId && !known
        ? [{ value: form.supplierId, label: form.supplierId }]
        : []),
      ...suppliers
        .map((s) => ({ value: s.id, label: s.name }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    ];
  }, [suppliers, form.supplierId]);

  if (!open || !mounted) return null;

  const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // Unit isn't editable — it follows the category, using the unit that category's
  // materials use in the catalogue. Overwrites any previous value, so switching
  // category can't leave the unit from the old one behind.
  const setCategory = (v: string) =>
    setForm((f) => ({ ...f, category: v, unit: unitHints[v.trim().toLowerCase()] ?? "" }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.name.trim()) return setError("Give the material a name.");
    if (!form.category.trim()) return setError("Pick a category.");
    // Unit comes from the category; a category with no catalogued unit can't be
    // saved, since the API requires one.
    if (!form.unit.trim()) {
      return setError("This category has no unit set yet — pick another category.");
    }

    // Required on create by CreateMaterialDto — blank used to be sent as 0, which
    // saved an unpriced material that read as "On request" everywhere downstream.
    // On edit the field can be cleared to mean "leave the stored rate alone",
    // since UpdateMaterialDto is partial and diffMaterial drops unchanged keys.
    if (!editing && !form.rate.trim()) return setError("Enter the rate.");
    const rate = Number(form.rate);
    if (form.rate.trim() !== "" && (!Number.isFinite(rate) || rate < 0)) {
      return setError("Rate has to be a positive number.");
    }

    // GST codes are 4, 6 or 8 digits (SAC is always 6). Optional, but a wrong
    // one flows into invoices, so a partial code is rejected rather than saved.
    // Only checked when the code was typed: a value picked from the register is
    // already a real code, and rejecting it on length would block a legitimate
    // one the backend happens to store differently.
    const hsn = form.hsnSac.trim();
    const fromRegister = hsnOptions.some((o) => o.value === hsn);
    if (hsn && !fromRegister && !/^(\d{4}|\d{6}|\d{8})$/.test(hsn)) {
      return setError("HSN / SAC has to be 4, 6 or 8 digits.");
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        category: form.category.trim(),
        unit: form.unit.trim(),
        // A blank rate only reaches here while editing, where it means unchanged —
        // seeded from the row, so sending it back is a no-op for diffMaterial.
        rateInr: form.rate.trim() === "" ? (material?.rateInr ?? 0) : rate,
        // 0/1, not a boolean — the DTO validates it as a number in [0, 1].
        selected: form.selected === "yes" ? 1 : 0,
        // Omitted rather than sent empty — the DTO treats it as optional.
        ...(form.description.trim() ? { description: form.description.trim() } : {}),
        // Null rather than "" so clearing means "unset", not "an empty value".
        // Narrowed back to the enum — form state is stringly-typed.
        itemType: (form.itemType as ItemType) || null,
        hsnSacCode: hsn || null,
        supplierId: form.supplierId || null,
      });
      setSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't save this material. Please try again.");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit material" : "Add material"}
    >
      <div className="relative flex h-full max-h-full w-full max-w-[700px] flex-col overflow-hidden rounded-none bg-[#0E0D0C] shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.07] animate-[fadeIn_0.15s_ease-out] sm:h-auto sm:rounded-3xl">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24D]/40 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#8A8178] transition-colors hover:bg-white/[0.06] hover:text-[#EDE7DE] cursor-pointer"
        >
          <X className="size-[18px]" />
        </button>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="no-scrollbar grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
            <aside className="relative hidden flex-col overflow-hidden rounded-2xl bg-[#191817] px-5 py-6 lg:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Package className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="whitespace-nowrap font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    {editing ? "Edit material" : "New material"}
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Name, category, rate</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center py-5">
                <ProjectFormIllustration className="w-full max-w-[158px]" />
                <h3 className="mt-6 text-center font-[Canela,serif] text-[17px] font-bold leading-tight text-[#C9A24D]">
                  One Shared Catalogue
                </h3>
                <p className="mt-2 text-center text-[12px] leading-relaxed text-white/75">
                  Rates here drive every estimate across your projects.
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col">
              {/* The left panel carries the header from lg up; this stands in below that. */}
              <div className="mb-4 flex items-center gap-3 pr-12 lg:hidden">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D] ring-1 ring-white/10">
                  <Package className="size-[19px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="font-[Canela,serif] text-[17px] font-semibold leading-tight text-white!">
                    {editing ? "Edit material" : "Add material"}
                  </h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/70!">Name, category, rate</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label text="Name" required={req} />
                  <Input
                    value={form.name}
                    onChange={set("name")}
                    placeholder="20mm Coarse Aggregate"
                    maxLength={160}
                    autoFocus
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Category" required={req} />
                  <SelectField
                    value={form.category}
                    onChange={setCategory}
                    options={categoryOptions}
                    placeholder="Select a category"
                    ariaLabel="Category"
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Unit" />
                  {/* Derived from the category, not chosen — shown read-only. */}
                  <p
                    aria-live="polite"
                    className="flex h-10 items-center truncate rounded-xl border border-white/[0.05] bg-[#0F0E0D] px-3.5 text-[13px] text-[#B7B0A7]"
                  >
                    {form.unit || <span className="text-[#5F5A55]">Set by category</span>}
                  </p>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Rate (₹)" required={req} />
                  <Input
                    value={form.rate}
                    onChange={(v) => set("rate")(v.replace(/[^\d.]/g, ""))}
                    placeholder="58"
                    inputMode="decimal"
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Item type" />
                  <SelectField
                    value={form.itemType}
                    onChange={set("itemType")}
                    options={ITEM_TYPE_OPTIONS}
                    placeholder="Not set"
                    ariaLabel="Item type"
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="HSN / SAC code" />
                  {hsnOptions.length > 0 ? (
                    // Real codes from the GST register, each with the rate it
                    // carries — picking one can't produce a code with no rate.
                    <SelectField
                      value={form.hsnSac}
                      onChange={set("hsnSac")}
                      options={hsnOptions}
                      placeholder="No code"
                      ariaLabel="HSN / SAC code"
                    />
                  ) : (
                    // Nothing on record (or the register couldn't be read), so
                    // the code stays typeable rather than unfillable.
                    <Input
                      value={form.hsnSac}
                      // Digits only, capped at 8 — the length check on submit
                      // rejects anything that isn't 4, 6 or 8.
                      onChange={(v) => set("hsnSac")(v.replace(/\D/g, "").slice(0, 8))}
                      placeholder="2523"
                      inputMode="numeric"
                    />
                  )}
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label text="Supplier" />
                  <SelectField
                    value={form.supplierId}
                    onChange={set("supplierId")}
                    options={supplierOptions}
                    placeholder="No supplier"
                    ariaLabel="Supplier"
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label text="Description" />
                  <textarea
                    value={form.description}
                    onChange={(e) => set("description")(e.target.value)}
                    placeholder="Fine metal for slabs"
                    rows={3}
                    maxLength={500}
                    className="no-scrollbar w-full resize-none rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] hover:border-white/[0.14] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Pinned outside the scroll area so the actions are never cropped. */}
          <div className="flex shrink-0 items-center justify-end gap-3 px-4 pb-5 pt-1 sm:px-5">
            {error && (
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-[#F04438]">
                {error}
              </p>
            )}
            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setForm(material ? toForm(material) : EMPTY);
                  setError(null);
                }}
                disabled={submitting}
                className="h-10 whitespace-nowrap rounded-full border border-white/[0.09] px-6 text-[13px] font-semibold text-[#C4BCB2] transition-colors hover:bg-white/[0.05] hover:text-[#F3EEE6] disabled:opacity-50 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-6 text-[13px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {editing ? "Save Changes" : "Add Material"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <label className="text-[12.5px] font-medium text-white/85">
      {text} {required && <span className="text-[#F04438]">*</span>}
    </label>
  );
}

function Input({
  value, onChange, ...rest
}: {
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <input
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] outline-none transition-colors placeholder:text-[#5F5A55] hover:border-white/[0.14] focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
    />
  );
}

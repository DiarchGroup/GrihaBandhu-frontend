"use client";

// Labelled input shared by the BOQ add/edit dialogs, matching the other admin
// modals' field styling.
export function Field({
  label, required, type = "text", value, onChange, placeholder, inputRef, hint, min, max,
}: {
  label: string; required?: boolean; type?: string;
  value: string; onChange: (v: string) => void; placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>; hint?: string;
  min?: number; max?: number;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className="text-[12.5px] font-medium text-white/85">
        {label} {required && <span className="text-[#F04438]">*</span>}
      </label>
      <input
        ref={inputRef}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        className="h-10 w-full rounded-xl border border-white/[0.07] bg-[#131211] px-3.5 text-[13px] text-[#F3EEE6] placeholder:text-[#5F5A55] outline-none transition-colors focus:border-[#C9A24D]/50 focus:ring-2 focus:ring-[#C9A24D]/12"
      />
      {hint && <p className="text-[11.5px] leading-snug text-white/45">{hint}</p>}
    </div>
  );
}

// A blank percent is valid — the caller omits it from the payload. A filled one
// has to land inside 0-100, matching the DTOs' bounds.
export function percentOk(v: string): boolean {
  if (v.trim() === "") return true;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 100;
}

// Rupees with paise only when they're non-zero — the rate-snapshot amounts
// carry long floating tails that would otherwise dominate a column.
export function money(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded)
    ? `₹${rounded.toLocaleString("en-IN")}`
    : `₹${rounded.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Trims float noise in quantities (24.380000000000003 → 24.38).
export function num(n: number): string {
  return Number(n.toFixed(2)).toLocaleString("en-IN");
}

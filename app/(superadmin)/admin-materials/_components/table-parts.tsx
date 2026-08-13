"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

// Table chrome and paging shared by the Materials and Suppliers tabs.

export const PAGE_SIZE = 10;

export function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}

export function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-4 align-middle ${className}`}>{children}</td>;
}

// Zebra stripe goes on cells, not the <tr>: border-separate won't paint a row
// background.
export function cellClass(index: number): string {
  return `transition-colors group-hover:bg-white/[0.05] ${index % 2 === 1 ? "bg-white/[0.022]" : ""}`;
}

// INR with Indian grouping, no decimals — rates are whole rupees.
export function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

function PagerButton({ children, disabled, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full border border-white/[0.09] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
    >
      {children}
    </button>
  );
}

// 1 … 4 5 6 … 20 — keeps the control narrow on long lists.
function pageNumbers(page: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(count - 1, page + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < count - 1) out.push("…");
  out.push(count);
  return out;
}

export function Pager({
  page, pageCount, onPage,
}: { page: number; pageCount: number; onPage: (n: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2.5 pt-2">
      <PagerButton disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <ChevronLeft className="size-5" />
      </PagerButton>
      {pageNumbers(page, pageCount).map((n, i) =>
        n === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-[14px] font-semibold text-white/45">…</span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onPage(n as number)}
            aria-current={n === page ? "page" : undefined}
            className={`grid size-10 place-items-center rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              n === page ? "bg-white/[0.09] text-white" : "text-white/70 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            {n}
          </button>
        ),
      )}
      <PagerButton disabled={page >= pageCount} onClick={() => onPage(page + 1)} aria-label="Next page">
        <ChevronRight className="size-5" />
      </PagerButton>
    </div>
  );
}

export function StatCard({
  label, value, sub, image, art = "max-h-[68px]",
}: {
  label: string; value: string; sub: string; image: string;
  /** Per-card height cap: the flat geometric icons read larger than the
      shaded ones at the same height, so they're dialled back individually. */
  art?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] px-4 py-4">
      <div className="min-w-0">
        <p className="text-[12.5px] text-white/70">{label}</p>
        <p className="mt-1.5 font-[Canela,serif] text-[26px] font-bold leading-none text-white!">{value}</p>
        <p className="mt-2 text-[11.5px] text-white/45">{sub}</p>
      </div>
      {/* Decorative art sits beside the text at its natural size, so nothing
          is scaled up or cropped by the card edge. */}
      <img
        src={image}
        alt=""
        aria-hidden
        className={`pointer-events-none w-auto max-w-[38%] shrink-0 select-none object-contain ${art}`}
      />
    </div>
  );
}

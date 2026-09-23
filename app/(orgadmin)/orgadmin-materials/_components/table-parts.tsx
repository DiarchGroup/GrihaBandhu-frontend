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
  label, value, sub, image, art,
}: {
  label: string; value: string; sub: string; image: string;
  art?: string;
}) {
  return (
    <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)] p-3.5 sm:px-4 sm:py-4 overflow-hidden group">
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] sm:text-[12.5px] text-white/70 leading-tight">{label}</p>
        <p className="mt-1.5 font-[Canela,serif] text-[18px] sm:text-[22px] md:text-[26px] font-bold leading-tight text-white! tabular-nums">{value}</p>
        <p className="mt-1.5 text-[10.5px] sm:text-[11.5px] text-white/45 leading-tight">{sub}</p>
      </div>
      <div className="pointer-events-none select-none hidden sm:flex items-center justify-center shrink-0 w-[94px] h-[84px]">
        <img
          src={image}
          alt=""
          aria-hidden
          className={`max-h-full max-w-full object-contain opacity-95 ${art ?? ""}`}
        />
      </div>
    </div>
  );
}

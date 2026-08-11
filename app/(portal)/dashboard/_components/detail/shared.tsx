export function Card({ title, subtitle, icon, children }: { title: string; subtitle?: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col h-full overflow-hidden rounded-3xl border border-[#C9923B]/80 bg-[#121214] shadow-[0_0_38px_-1px_rgba(201,146,59,0.30),inset_0_0_60px_-14px_rgba(201,146,59,0.38)]">
      <header className="flex items-center gap-3 px-5 py-4 shrink-0">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#C9923B]/40 bg-white/[0.04] text-[#C9A24D]">
          {icon}
        </span>
        <span className="min-w-0 leading-tight">
          <h2 className="truncate font-[Canela,serif] text-[17px] font-bold text-white!">{title}</h2>
          {subtitle && <p className="mt-0.5 truncate text-[11.5px] text-white/45">{subtitle}</p>}
        </span>
      </header>
      <div className="flex-1 px-4 pb-4">{children}</div>
    </section>
  );
}

// Inset panel used inside cards for grouped rows.
export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-white/[0.07] bg-[#17161A] ${className}`}>{children}</div>
  );
}

// Shared section header: gold micro-label over a Canela title, hairline rule
// beneath. Used by every dashboard section so they read as one set.
export function SectionHeading({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <header className="border-b border-white/[0.08] px-6 pb-4 pt-6 sm:px-7">
      <h2 className="inline-flex items-center gap-2.5 text-[19px] leading-none tracking-[-0.035em] text-white">
        {icon && <span className="text-[#C9A24D]">{icon}</span>}
        <span style={{ fontFamily: "Canela, Georgia, serif", fontWeight: 400 }}>{title}</span>
      </h2>
    </header>
  );
}

// Omitted entirely when the backend sent nothing — no placeholder dashes.
export function InfoRow({ label, value, icon, wrap }: { label: string; value: string | null; strong?: boolean; icon?: React.ReactNode; wrap?: boolean }) {
  if (value === null) return null;

  // Top-aligned rather than centred: a wrapping value would otherwise pull its
  // icon out of line with the neighbouring rows.
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      {icon && (
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#C9923B]/40 bg-white/[0.04] text-[#C9A24D]">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 leading-tight">
        <dt className="text-[13px] text-white/50">{label}</dt>
        <dd className={`mt-1.5 font-[Canela,serif] text-[15px] font-bold text-white! ${wrap ? "" : "truncate"}`}>{value}</dd>
      </span>
    </div>
  );
}

export function EmptyState({ message, action, icon }: { message: string, action?: React.ReactNode, icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-[#131211] rounded-2xl border border-dashed border-white/[0.10]">
      {icon && <div className="size-12 rounded-full bg-white/[0.05] border border-white/[0.08] grid place-items-center mb-4 text-[#C9A24D]">{icon}</div>}
      <p className="text-[14px] font-medium text-white/55 max-w-sm mb-6">{message}</p>
      {action}
    </div>
  );
}

export function MetricRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 px-4 py-3.5">
      <dt className="text-[12.5px] text-white/55">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function StatusBadge({ status }: { status: string | null }) {
  if (!status) return null;
  const key = status.toLowerCase();
  const styles =
    key.includes("hold") ? "bg-[#FB923C]/15 text-[#FDBA74] ring-[#FB923C]/40"
    : key.includes("delay") || key.includes("risk") ? "bg-[#F04438]/15 text-[#FCA5A5] ring-[#F04438]/40"
    : key.includes("complete") || key.includes("done") ? "bg-white/[0.06] text-white/60 ring-white/[0.12]"
    : "bg-[#9333EA]/25 text-[#E9D5FF] ring-[#A855F7]/50";
  const dot =
    key.includes("hold") ? "bg-[#FB923C]"
    : key.includes("delay") || key.includes("risk") ? "bg-[#F04438]"
    : key.includes("complete") || key.includes("done") ? "bg-white/50"
    : "bg-[#D8B4FE]";
  return (
    <span
      title={status}
      className={`inline-flex max-w-full min-w-0 shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${styles}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${dot}`} />
      <span className="min-w-0 truncate">{status}</span>
    </span>
  );
}

// Stat tile: label pinned top-left, figure at the base, 3D illustration bleeding
// off the bottom-right corner. Mirrors the admin dashboard's metric cards.
const heroShell =
  "relative flex h-[104px] min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#18181A] p-4.5 group";

const heroArt =
  "absolute bottom-0 right-3 h-18 w-auto max-w-[130px] shrink-0 object-contain opacity-95 transition-transform group-hover:scale-105";

export function HeroStat({
  label,
  value,
  unit,
  accent,
  danger,
  compact,
  image,
  art,
}: {
  label: string;
  value: string | null;
  unit?: string;
  /** Gold figure, for the headline stat. */
  accent?: boolean;
  /** Red figure, matching the budget tile. */
  danger?: boolean;
  /** Smaller type for long INR strings so they stay inside the card. */
  compact?: boolean;
  /** Illustration bled off the bottom-right corner. */
  image?: string;
  /** Inline artwork, for tiles with no matching image asset. */
  art?: React.ReactNode;
}) {
  if (value === null) return null;

  return (
    <div className={heroShell}>
      <span className="text-xs font-medium text-zinc-400 truncate">{label}</span>
      <div className="relative z-10 flex items-end justify-between gap-2">
        <span className="flex min-w-0 items-baseline gap-1">
          <span
            title={value}
            className={`min-w-0 font-extrabold leading-none tabular-nums ${
              compact ? "text-2xl break-all" : "text-3xl truncate"
            } ${accent ? "text-[#E5C158]" : danger ? "text-[#EF4444]" : "text-white"}`}
          >
            {value}
          </span>
          {unit && <span className="shrink-0 text-[11px] font-medium text-zinc-500">{unit}</span>}
        </span>
      </div>
      {image ? <img src={image} alt="" aria-hidden className={heroArt} /> : art}
    </div>
  );
}

/** Progress is shown exactly as the backend reports it — no % sign, no clamping. */
export function HeroProgressCard({ percent }: { percent: number | null }) {
  if (percent === null) return null;

  return (
    <div className={heroShell}>
      <span className="text-xs font-medium text-zinc-400">Progress in %</span>
      <div className="relative z-10 flex items-end justify-between">
        <span className="text-3xl font-extrabold leading-none text-white tabular-nums">{percent}</span>
      </div>
      <img src="/admin/dash-in-progress.webp" alt="" aria-hidden className={heroArt} />
    </div>
  );
}


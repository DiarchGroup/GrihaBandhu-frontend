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
// ReactNode, not string: the Status row renders a badge. The Canela/bold
// styling applies only to a string.
export function InfoRow({ label, value, icon, wrap, muted }: { label: string; value: React.ReactNode; strong?: boolean; icon?: React.ReactNode; wrap?: boolean; muted?: boolean }) {
  if (value === null || value === undefined) return null;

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
        {/* muted marks a placeholder ("Not set") so it doesn't read as data. */}
        <dd className={typeof value === "string"
          ? `mt-1.5 font-[Canela,serif] text-[15px] font-bold ${muted ? "text-white/35!" : "text-white!"} ${wrap ? "" : "truncate"}`
          : "mt-1.5 flex min-w-0"}>{value}</dd>
      </span>
    </div>
  );
}

export function EmptyState({ message, action, icon }: { message: string, action?: React.ReactNode, icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-[#131211] rounded-2xl border border-dashed border-white/[0.10]">
      {icon && <div className="size-12 rounded-full bg-white/[0.05] border border-white/[0.08] grid place-items-center mb-4 text-[#C9A24D]">{icon}</div>}
      <p className={`text-[14px] font-medium text-white/55 max-w-sm ${action ? "mb-6" : ""}`}>{message}</p>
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

export function StatusBadge({ status, dot = false, bold = false }: {
  status: string | null;
  /** Leading colour dot. Off by default — the colour alone carries the state. */
  dot?: boolean;
  /** Matches the Canela bold weight of the InfoRow values around it. */
  bold?: boolean;
}) {
  if (!status) return null;
  const key = status.toLowerCase();
  // "track" first: a broader rule would otherwise claim it.
  const color =
    key.includes("track") || key.includes("schedule") ? "text-[#22C55E]"
    : key.includes("delay") || key.includes("risk") ? "text-[#F04438]"
    : key.includes("complete") || key.includes("done") ? "text-[#94A3B8]"
    : key.includes("hold") || key.includes("pause") ? "text-[#FB923C]"
    : "text-[#FACC15]";
  return (
    <span
      title={status}
      className={`inline-flex max-w-full min-w-0 shrink-0 items-center gap-1.5 ${
        bold ? "font-[Canela,serif] text-[15px] font-bold" : "text-[13px] font-medium"
      } ${color}`}
    >
      {dot && <span className="size-1 shrink-0 rounded-full bg-current" />}
      <span className="min-w-0 truncate">{status}</span>
    </span>
  );
}

// Stat tile: label pinned top-left, figure at the base, 3D illustration bleeding
// off the bottom-right corner. Mirrors the admin dashboard's metric cards.
// pt > pb so the added height reads as headroom above the label, keeping the
// figure at the same distance from the bottom edge.
const heroShell =
  "relative flex h-[110px] min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-zinc-800/80 bg-[#18181A] px-3.5 pt-4.5 pb-3 group";

const heroArtBox =
  "pointer-events-none select-none hidden sm:flex items-center justify-center absolute right-3.5 top-3 w-[94px] h-[86px]";

const heroArtImg =
  "max-h-full max-w-full object-contain opacity-95";

export function HeroStat({
  label,
  value,
  unit,
  note,
  danger,
  compact,
  image,
  imageClassName,
  art,
}: {
  label: string;
  value: string | null;
  unit?: string;
  /** Small line under the figure — e.g. a large amount spelled out. */
  note?: string | null;
  /** Red figure, for figures that need a warning read. Default is gold. */
  danger?: boolean;
  /** Smaller type for long INR strings so they stay inside the card. */
  compact?: boolean;
  /** Illustration bled off the bottom-right corner. */
  image?: string;
  /** Per-tile size/offset override, for art whose aspect differs from the set. */
  imageClassName?: string;
  /** Inline artwork, for tiles with no matching image asset. */
  art?: React.ReactNode;
}) {
  const displayValue = value ?? "—";

  return (
    <div className={heroShell}>
      <span className="text-[12px] font-medium text-zinc-400 truncate">{label}</span>
      <div className="relative z-10 flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-1">
          <span
            className={`min-w-0 truncate font-extrabold leading-none tabular-nums ${
              compact ? "text-2xl" : "text-[26px]"
            } ${danger ? "text-[#EF4444]" : "text-[#E5C158]"}`}
          >
            {displayValue}
          </span>
          {unit && <span className="shrink-0 text-[10px] font-medium text-zinc-500">{unit}</span>}
        </span>
        {note && (
          <span className="truncate text-[10.5px] font-medium text-zinc-500">{note}</span>
        )}
      </div>
      {image ? (
        <div className={heroArtBox}>
          <img
            src={image}
            alt=""
            aria-hidden
            className={`${heroArtImg} ${imageClassName ?? ""}`}
          />
        </div>
      ) : art ? (
        <div className={heroArtBox}>{art}</div>
      ) : null}
    </div>
  );
}

/** Progress is shown exactly as the backend reports it — no clamping. */
export function HeroProgressCard({ percent }: { percent: number | null }) {
  if (percent === null) return null;

  return (
    <div className={heroShell}>
      <span className="text-[12px] font-medium text-zinc-400">Progress</span>
      <div className="relative z-10 flex items-end justify-between">
        <span className="text-[26px] font-extrabold leading-none text-[#E5C158] tabular-nums">{percent}%</span>
      </div>
      <div className={heroArtBox}>
        <img src="/customer/dash-in-progress.webp" alt="" aria-hidden className={heroArtImg} />
      </div>
    </div>
  );
}


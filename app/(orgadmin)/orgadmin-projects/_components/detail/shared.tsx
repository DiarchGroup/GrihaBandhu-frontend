// Dark/gold detail-view primitives, matching the admin-projects list styling.

export function Card({
  title,
  subtitle,
  icon,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)]">
      <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
        <span className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-[#C9A24D]">
            {icon}
          </span>
          <span className="min-w-0 leading-tight">
            <h2 className="truncate font-[Canela,serif] text-[14px] sm:text-[15px] font-bold text-white!">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-[11px] sm:text-[11.5px] text-white/45">
                {subtitle}
              </p>
            )}
          </span>
        </span>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4">{children}</div>
    </section>
  );
}

// Inset panel used inside cards for grouped rows.
export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-white/[0.06] bg-[#131211] ${className}`}
    >
      {children}
    </div>
  );
}

export function InfoRow({
  label,
  value,
  icon,
  wrap,
}: {
  // ReactNode, not string: Status renders a badge. The Canela/bold styling
  // below applies only to a string.
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  wrap?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      {icon && (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.05] text-[#C9A24D]">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1 leading-tight">
        <dt className="text-[12px] text-white/50">{label}</dt>
        <dd
          className={
            typeof value === "string"
              ? `mt-1 font-[Canela,serif] text-[14px] font-bold text-white! ${wrap ? "" : "truncate"}`
              : "mt-1.5 flex min-w-0"
          }
        >
          {value}
        </dd>
      </span>
    </div>
  );
}

export function MetricRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-6 px-4 py-3.5">
      <dt className="text-[12.5px] text-white/55">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function StatusBadge({
  status,
  bold = false,
}: {
  status: string;
  /** Matches the Canela bold weight of the InfoRow values around it. */
  bold?: boolean;
}) {
  const key = status.toLowerCase();
  // "track" first: a broader rule would otherwise claim it.
  const color =
    key.includes("track") || key.includes("schedule")
      ? "text-[#22C55E]"
      : key.includes("approve")
        ? "text-[#22C55E]"
        : key.includes("delay") ||
            key.includes("risk") ||
            key.includes("reject")
          ? "text-[#F04438]"
          : key.includes("complete") || key.includes("done")
            ? "text-[#94A3B8]"
            : key.includes("draft")
              ? "text-white/55"
              : key.includes("hold") || key.includes("pause")
                ? "text-[#FB923C]"
                : "text-[#FACC15]";
  return (
    <span
      className={`inline-flex shrink-0 items-center ${
        bold
          ? "font-[Canela,serif] text-[14px] font-bold"
          : "text-[12px] font-semibold"
      } ${color}`}
    >
      {status}
    </span>
  );
}

export function HeroStat({
  label,
  value,
  unit,
  note,
  icon,
}: {
  label: string;
  value: string;
  unit?: string;
  /** Small line under the figure — e.g. a large amount spelled out. */
  note?: string | null;
  icon?: React.ReactNode;
}) {
  return (
    <div className={`${heroShell} px-4 py-3.5`}>
      {icon && <span className="text-[#C9A24D]">{icon}</span>}
      <p className="mt-3 text-[12px] text-white/55">{label}</p>
      <p className="mt-1 text-[18px] font-bold leading-tight text-white">
        {value}
        {unit && (
          <span className="ml-1 text-[11px] font-medium text-white/40">
            {unit}
          </span>
        )}
      </p>
      {note && (
        <p className="mt-1 truncate text-[11px] font-medium text-white/40">
          {note}
        </p>
      )}
    </div>
  );
}

// Gold-tinted card shell shared by the hero stats and the progress dial.
const heroShell =
  "rounded-2xl border border-[#C9A24D]/30 bg-[linear-gradient(150deg,#191510_0%,#121110_55%,#0F0E0D_100%)]";

// `percent` is undefined when the API sends no progress_percent — the ring
// stays empty and the readout shows a dash rather than an implied 0%.
export function HeroProgressCard({
  percent,
  note,
}: {
  percent?: number;
  note: string;
}) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const known = percent !== undefined;
  const clamped = known ? Math.min(100, Math.max(0, percent)) : 0;
  const dash = (clamped / 100) * c;
  return (
    <div className={`${heroShell} px-4 py-3.5`}>
      <ChartGlyph />
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] text-white/55">Progress</p>
          <p className="mt-1 truncate font-[Canela,serif] text-[18px] font-bold text-white!">
            {note}
          </p>
        </div>
        <span className="relative grid size-14 shrink-0 place-items-center">
          <svg viewBox="0 0 36 36" className="size-14 -rotate-90">
            <circle
              cx="18"
              cy="18"
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="3.5"
            />
            <circle
              cx="18"
              cy="18"
              r={r}
              fill="none"
              stroke="#22C55E"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${c}`}
            />
          </svg>
          <span
            className={`absolute text-[12px] font-bold tabular-nums ${known ? "text-white" : "text-white/40"}`}
          >
            {known ? `${Math.round(clamped)}%` : "-"}
          </span>
        </span>
      </div>
    </div>
  );
}

function ChartGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="#C9A24D"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="M2.5 11.5 6 7l3 3 4.5-5.5" />
      <path d="M10.5 4.5h3v3" />
    </svg>
  );
}

// Shared section shell for tabs that aren't built from Card.
export { TabSection } from "@/components/ui/section-panel";

// Gold pill button used for the primary action in tab headers.
export function GoldButton({
  children,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#F5C77E]/40 bg-gradient-to-r from-[#C8953C] via-[#D4A345] to-[#B8852C] px-3 text-[12px] font-bold text-white shadow-[0_4px_16px_rgba(200,149,60,0.30)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:h-9 sm:gap-2 sm:px-4 sm:text-[12.5px]"
    >
      {children}
    </button>
  );
}

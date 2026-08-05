export function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col h-full bg-white rounded-[32px] border border-[#ECE6DD] shadow-sm transition-all duration-300 overflow-hidden p-8 group hover:shadow-[0_12px_40px_rgba(43,10,69,0.06)]">
      <header className="flex items-center gap-3 mb-8 shrink-0">
        <div className="size-10 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] grid place-items-center text-[#2B0A45] group-hover:bg-[#2B0A45] group-hover:text-[#D4A34A] transition-colors shadow-sm">
          {icon}
        </div>
        <h2 className="font-header text-[26px] tracking-tight text-[#0D0B0E]">{title}</h2>
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}

// Shared section header: gold micro-label over a Canela title, hairline rule
// beneath. Used by every dashboard section so they read as one set.
export function SectionHeading({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <header className="border-b border-[var(--lux-line)] px-6 pb-4 pt-6 sm:px-7">
      <h2 className="inline-flex items-center gap-2.5 text-[19px] leading-none tracking-[-0.035em] text-[var(--lux-deep)]">
        {icon && <span className="text-[var(--lux-moss)] opacity-60">{icon}</span>}
        <span style={{ fontFamily: "Canela, Georgia, serif", fontWeight: 400 }}>{title}</span>
      </h2>
    </header>
  );
}

// Omitted entirely when the backend sent nothing — no placeholder dashes.
export function InfoRow({ label, value, strong, wrap }: { label: string; value: string | null; strong?: boolean; wrap?: boolean }) {
  if (value === null) return null;

  return (
    <div className="flex items-start justify-between gap-6 py-4 border-b border-[#ECE6DD] last:border-0 group transition-colors">
      <dt className="text-[11px] font-bold uppercase tracking-widest text-[#8F8A94] shrink-0 group-hover:text-[#2B0A45] transition-colors pt-0.5">{label}</dt>
      <dd className={`text-[14px] font-medium text-right ${wrap ? "" : "truncate"} text-[#0D0B0E]`}>{value}</dd>
    </div>
  );
}

export function EmptyState({ message, action, icon }: { message: string, action?: React.ReactNode, icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-[#FCFAF6] rounded-[24px] border border-[#ECE6DD] border-dashed">
      {icon && <div className="size-12 rounded-full bg-white border border-[#ECE6DD] grid place-items-center mb-4 text-[#A8A3AD] shadow-sm">{icon}</div>}
      <p className="text-[14px] font-medium text-[#8F8A94] max-w-sm mb-6">{message}</p>
      {action}
    </div>
  );
}

export function MetricRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-4 border-b border-[#ECE6DD] last:border-0 group transition-colors">
      <dt className="text-[11px] font-bold uppercase tracking-widest text-[#8F8A94] group-hover:text-[#2B0A45] transition-colors">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function StatusBadge({ status }: { status: string | null }) {
  if (!status) return null;
  const key = status.toLowerCase();
  const isHold = key.includes("hold");
  return (
    <span
      title={status}
      className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase shadow-sm ${isHold ? "bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]" : "bg-[#F3E8FF] text-[#6B21A8] border border-[#E9D5FF]"}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full animate-pulse ${isHold ? "bg-[#D97706]" : "bg-[#9333EA]"}`} />
      <span className="min-w-0 truncate">{status}</span>
    </span>
  );
}

// royal-stat translated to light: 18px radius, micro-label pinned top, the
// figure sitting at the base of the cell, gold border on hover.
export function HeroStat({
  label,
  value,
  unit,
  accent,
  compact,
}: {
  label: string;
  value: string | null;
  unit?: string;
  accent?: boolean;
  /** Smaller type for long INR strings so they stay inside the card. */
  compact?: boolean;
}) {
  if (value === null) return null;

  return (
    <div className="bg-white/80 backdrop-blur-xl border border-[#ECE6DD] rounded-[24px] p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(43,10,69,0.06)] min-h-[120px] h-full flex flex-col justify-end group min-w-0 overflow-hidden">
      <div className="flex items-baseline gap-1 mb-1.5 min-w-0">
        <p
          title={value}
          className={`min-w-0 font-medium tracking-tight leading-none tabular-nums ${
            compact
              ? "text-[18px] sm:text-[20px] xl:text-[22px] break-all"
              : "text-[24px] sm:text-[28px] truncate"
          } ${accent ? "text-[#D4A34A]" : "text-[#0D0B0E]"}`}
        >
          {value}
        </p>
        {unit && (
          <span className="text-[12px] sm:text-[13px] font-medium text-[#8F8A94] shrink-0">
            {unit}
          </span>
        )}
      </div>
      <h3 className="text-[11px] font-medium text-[#8F8A94] truncate">{label}</h3>
    </div>
  );
}

export function HeroProgressCard({ percent }: { percent: number | null }) {
  if (percent === null) return null;

  return (
    <div className="bg-white/80 backdrop-blur-xl border border-[#ECE6DD] rounded-[24px] p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(43,10,69,0.06)] min-h-[120px] h-full flex flex-col justify-end relative overflow-hidden group min-w-0">
      <div className="flex items-end justify-between z-10 mb-1.5 min-w-0">
        <p className="text-[24px] sm:text-[28px] font-medium tracking-tight text-[#2B0A45] leading-none tabular-nums">
          {percent}%
        </p>
      </div>
      <h3 className="text-[11px] font-medium text-[#8F8A94] z-10">Progress</h3>

      {/* Background decoration representing a progress bar */}
      <div className="absolute bottom-0 left-0 w-full h-1">
        <div
          className="h-full bg-[#2B0A45] rounded-r-full max-w-full"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}

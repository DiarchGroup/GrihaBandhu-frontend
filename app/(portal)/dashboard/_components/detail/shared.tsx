export function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-[18px] border border-[var(--lux-line)] bg-white overflow-hidden">
      <SectionHeading title={title} icon={icon} />
      <div className="px-6 pb-2 sm:px-7">{children}</div>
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
    <div className="flex items-start justify-between gap-6 py-3">
      <dt className="text-[13px] text-[var(--lux-moss)] opacity-80 shrink-0">{label}</dt>
      <dd className={`text-[13px] text-right ${wrap ? "" : "truncate"} ${strong ? "font-medium text-[var(--lux-deep)]" : "text-[var(--lux-moss)]"}`}>{value}</dd>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <p className="px-6 py-10 text-center text-[13px] text-[var(--lux-moss)] opacity-70">{message}</p>
  );
}

export function MetricRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <dt className="text-[13px] text-[var(--lux-moss)] opacity-80">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function StatusBadge({ status }: { status: string | null }) {
  if (!status) return null;
  const key = status.toLowerCase();
  const isHold = key.includes("hold");
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ring-1 ring-inset bg-[var(--lux-paper)] text-[var(--lux-deep)] ring-[var(--lux-line)]`}>
      <span className={`size-1.5 rounded-full ${isHold ? "bg-[var(--lux-gold)]" : "bg-[var(--lux-moss)]"}`} /> {status}
    </span>
  );
}

// royal-stat translated to light: 18px radius, micro-label pinned top, the
// figure sitting at the base of the cell, gold border on hover.
export function HeroStat({ label, value, unit, accent }: { label: string; value: string | null; unit?: string; accent?: boolean }) {
  if (value === null) return null;

  return (
    <div className="flex min-h-[112px] flex-col justify-between gap-3 rounded-[18px] border border-[var(--lux-line)] bg-white px-5 py-4 transition-[border-color,transform] duration-250 hover:-translate-y-1 hover:border-[#C9A24D]/55">
      {/* tracking-[0.12em] adds trailing space after the last letter; the -0.12em
          right margin pulls it back so the label starts and ends flush. */}
      <p className="text-[8.5px] font-extrabold uppercase leading-none tracking-[0.12em] text-[var(--lux-moss)] opacity-60 -mr-[0.12em]">
        {label}
      </p>
      <p className="flex min-w-0 items-baseline gap-1.5 leading-none">
        <span
          className={`truncate text-[25px] tracking-[-0.05em] ${accent ? "text-[#C9A24D]" : "text-[var(--lux-deep)]"}`}
          style={{ fontFamily: "Canela, Georgia, serif", fontWeight: 400 }}
        >
          {value}
        </span>
        {unit && <span className="shrink-0 text-[10px] font-normal tracking-normal text-[var(--lux-moss)] opacity-60">{unit}</span>}
      </p>
    </div>
  );
}

export function HeroProgressCard({ percent }: { percent: number | null }) {
  if (percent === null) return null;

  const r = 18;
  const c = 2 * Math.PI * r;
  const dash = (percent / 100) * c;
  // Same footprint as HeroStat: one track, label pinned top, figure at the base.
  return (
    <div className="flex min-h-[112px] flex-col justify-between gap-3 rounded-[18px] border border-[var(--lux-line)] bg-white px-5 py-4 transition-[border-color,transform] duration-250 hover:-translate-y-1 hover:border-[#C9A24D]/55">
      <p className="text-[8.5px] font-extrabold uppercase leading-none tracking-[0.12em] text-[var(--lux-moss)] opacity-60 -mr-[0.12em]">
        Progress
      </p>
      {/* Figure first, ring after: keeps the number on the same left edge as the
          plain stat cards so the row reads as one baseline. */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[25px] leading-none tracking-[-0.05em] text-[var(--lux-deep)]"
          style={{ fontFamily: "Canela, Georgia, serif", fontWeight: 400 }}
        >
          {percent}%
        </span>
        {/* Full track ring, then the filled arc over it. The track needs an
            explicit colour: --lux-line is 14% alpha and vanishes at this size. */}
        <span className="grid size-14 shrink-0 place-items-center">
          <svg viewBox="0 0 44 44" className="size-14 -rotate-90" aria-hidden="true">
            <circle cx="22" cy="22" r={r} fill="none" stroke="#E8E4DC" strokeWidth="5" />
            <circle
              cx="22"
              cy="22"
              r={r}
              fill="none"
              stroke="#C9A24D"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${c}`}
            />
          </svg>
        </span>
      </div>
    </div>
  );
}

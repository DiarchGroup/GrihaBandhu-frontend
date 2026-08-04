export function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--lux-deep)]">{icon} {title}</h2>
      </header>
      <div className="px-6 py-2">{children}</div>
    </section>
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

export function HeroStat({ label, value, unit, accent }: { label: string; value: string | null; unit?: string; accent?: boolean }) {
  if (value === null) return null;

  return (
    <div className="rounded-[16px] border border-[var(--lux-line)] bg-white px-5 py-4 shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--lux-moss)] opacity-70">{label}</p>
      <p className="mt-1 text-[18px] font-medium text-[var(--lux-deep)] leading-tight">
        {accent ? <span className="text-[var(--lux-moss)]">{value}</span> : value}
        {unit && <span className="ml-1 text-[11px] font-normal text-[var(--lux-moss)] opacity-70">{unit}</span>}
      </p>
    </div>
  );
}

export function HeroProgressCard({ percent }: { percent: number | null }) {
  if (percent === null) return null;

  const r = 18;
  const c = 2 * Math.PI * r;
  const dash = (percent / 100) * c;
  return (
    <div className="flex items-center gap-4 rounded-[16px] border border-[var(--lux-line)] bg-white px-5 py-4 shadow-sm">
      <span className="relative grid size-12 shrink-0 place-items-center">
        <svg viewBox="0 0 44 44" className="size-12 -rotate-90">
          <circle cx="22" cy="22" r={r} fill="none" stroke="var(--lux-ivory)" strokeWidth="4" />
          <circle cx="22" cy="22" r={r} fill="none" stroke="var(--lux-gold)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${dash} ${c}`} />
        </svg>
        <span className="absolute text-[11px] font-semibold text-[var(--lux-deep)]">{percent}%</span>
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--lux-moss)] opacity-70">Progress</p>
        <p className="mt-0.5 text-[12px] font-medium text-[var(--lux-deep)]">Complete</p>
      </div>
    </div>
  );
}

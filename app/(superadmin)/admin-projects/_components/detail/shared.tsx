export function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
        <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-[#111111]">{icon} {title}</h2>
      </header>
      <div className="px-5 py-1.5">{children}</div>
    </section>
  );
}

export function InfoRow({ label, value, strong, wrap }: { label: string; value: string; strong?: boolean; wrap?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <dt className="text-[13px] text-[#6B7280] shrink-0">{label}</dt>
      <dd className={`text-[13px] text-right ${wrap ? "" : "truncate"} ${strong ? "font-semibold text-[#111111]" : "text-[#374151]"}`}>{value}</dd>
    </div>
  );
}

export function MetricRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <dt className="text-[13px] text-[#6B7280]">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function Avatar({ name, i }: { name: string; i: number }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const tints = [
    "bg-[#EFF5FF] text-[#2563EB]",
    "bg-[#ECFDF5] text-[#059669]",
    "bg-[#EEF2FF] text-[#4F46E5]",
    "bg-[#FEF3F2] text-[#DC2626]",
    "bg-[#FFF7ED] text-[#C2410C]",
  ];
  return (
    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${tints[i % tints.length]}`}>
      {initials}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const styles =
    key.includes("hold") ? "bg-[#FEF6E7] text-[#92590B] ring-[#F6E2B8]"
    : key.includes("complete") || key.includes("done") ? "bg-[#ECFDF5] text-[#059669] ring-[#BBF7D0]"
    : "bg-[#ECFDF5] text-[#059669] ring-[#BBF7D0]";
  const dot = key.includes("hold") ? "bg-[#F59E0B]" : "bg-[#10B981]";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ring-1 ${styles}`}>
      <span className={`size-1.5 rounded-full ${dot}`} /> {status}
    </span>
  );
}

export function HeroStat({ label, value, unit, accent }: { label: string; value: string; unit?: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-[#E8EAED] bg-[#FAFBFC] px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">{label}</p>
      <p className="mt-1 text-[17px] font-extrabold text-[#111111] leading-tight">
        {accent ? <span className="text-[#059669]">{value}</span> : value}
        {unit && <span className="ml-1 text-[11px] font-medium text-[#9CA3AF]">{unit}</span>}
      </p>
    </div>
  );
}

export function HeroProgressCard({ percent, note }: { percent: number; note: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const dash = (percent / 100) * c;
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#E8EAED] bg-[#FAFBFC] px-4 py-3">
      <span className="relative grid size-12 shrink-0 place-items-center">
        <svg viewBox="0 0 44 44" className="size-12 -rotate-90">
          <circle cx="22" cy="22" r={r} fill="none" stroke="#EDEEF1" strokeWidth="4" />
          <circle cx="22" cy="22" r={r} fill="none" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${dash} ${c}`} />
        </svg>
        <span className="absolute text-[11px] font-extrabold text-[#111111]">{percent}%</span>
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">Progress</p>
        <p className="mt-0.5 text-[12px] font-medium text-[#6B7280]">{note}</p>
      </div>
    </div>
  );
}

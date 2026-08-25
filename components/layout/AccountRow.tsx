// Identity row in a navbar's account dropdown. Shared by all three navbars.
export default function AccountRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 min-h-[37px] px-2 w-full rounded-lg text-white/90 text-[10px] font-extrabold tracking-[0.04em] hover:bg-white/10 transition-colors">
      {icon}
      <span className="truncate" title={`${label}: ${value}`}>
        {label}: <span className="font-medium text-white/70">{value}</span>
      </span>
    </div>
  );
}

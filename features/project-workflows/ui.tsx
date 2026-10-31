import type { ReactNode } from "react";
export const fieldClass =
  "mt-1 block w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-white focus:border-[#C9A24D] focus:outline-none disabled:opacity-50";
export const buttonClass =
  "rounded-full bg-[#C9A24D] px-5 py-2 font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50";
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="space-y-4 rounded-2xl border border-white/15 bg-[#111010] p-5 text-white"
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
export function Failure({ error }: { error: Error | null }) {
  return error ? (
    <p role="alert" className="text-sm text-amber-200">
      {error.message} Your edits are retained. Refresh to check the latest saved
      revision before retrying.
    </p>
  ) : null;
}
export function LoadMore({
  hasNext,
  pending,
  onLoad,
}: {
  hasNext: boolean;
  pending: boolean;
  onLoad: () => void;
}) {
  return hasNext ? (
    <button
      type="button"
      disabled={pending}
      onClick={onLoad}
      className="rounded-full border border-white/25 px-4 py-2"
    >
      {pending ? "Loading older records…" : "Load older records"}
    </button>
  ) : null;
}

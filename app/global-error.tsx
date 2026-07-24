"use client";

// Explicit global-error boundary. Also works around a Next 16 + Turbopack bug
// where prerendering the internal /_global-error route throws a workStore
// invariant during `next build` (vercel/next.js#87719).
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#111111] flex flex-col items-center justify-center p-6 text-[#D9D9D9]">
        <div className="text-center space-y-6 max-w-md">
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#D6A34A] bg-[#D6A34A]/10 px-3 py-1 rounded-full border border-[#D6A34A]/15">
              Error
            </span>
            <h1 className="text-[40px] font-black uppercase tracking-tight text-white leading-tight mt-3">
              Something Broke
            </h1>
            <p className="text-sm text-white/50 leading-relaxed max-w-sm mx-auto font-medium">
              An unexpected error occurred. Try again, or return to safety.
            </p>
          </div>

          <button
            onClick={reset}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#D6A34A] text-[#111111] px-8 text-sm font-bold hover:bg-white transition-all cursor-pointer shadow-md"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}

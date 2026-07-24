"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export const POST_LOGIN_REDIRECT_KEY = "postLoginRedirect";

export default function PostLoginRedirect() {
  const router = useRouter();
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    let target: string | null = null;
    try {
      target = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    } catch {
      // sessionStorage unavailable (private mode) — nothing to do.
    }
    if (!target) return;

    try {
      sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    } catch {
      /* ignore */
    }

    setRedirecting(true);
    router.replace(target);
  }, [router]);

  if (!redirecting) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <span
          className="size-8 animate-spin rounded-full border-2 border-[#0B3B25]/20 border-t-[#0B3B25]"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-[#0B3B25]">Signing you in…</p>
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";

// Navigates the browser to `to` (a proxied external endpoint, not an RSC route).
// When `preserveReturnTo` is set, the CURRENT page path+query is appended as the
// `returnTo` param so login bounces the user back to where they were, instead of
// a hardcoded landing route. Computed in the browser so it's always the real URL.
export default function ExternalRedirect({
  to,
  preserveReturnTo = false,
}: {
  to: string;
  preserveReturnTo?: boolean;
}) {
  useEffect(() => {
    let target = to;
    if (preserveReturnTo) {
      const returnTo = window.location.pathname + window.location.search;
      const url = new URL(to, window.location.origin);
      url.searchParams.set("returnTo", returnTo);
      // Keep it same-origin-relative so the proxy rewrite still matches.
      target = url.pathname + url.search;
    }
    window.location.replace(target);
  }, [to, preserveReturnTo]);

  return null;
}

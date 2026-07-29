"use client";

import { useEffect } from "react";
import { loginUrl } from "@/lib/login";

// Navigates the browser to `to` (a proxied external endpoint, not an RSC route).
// When `loginRedirect` is set, `to` is ignored and the browser is sent to the
// backend's WorkOS login entrypoint.
export default function ExternalRedirect({
  to,
  loginRedirect = false,
}: {
  to?: string;
  loginRedirect?: boolean;
}) {
  useEffect(() => {
    const target = loginRedirect ? loginUrl() : to;
    if (target) window.location.replace(target);
  }, [to, loginRedirect]);

  return null;
}

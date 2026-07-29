// The backend owns WorkOS login; the browser hits it on the backend host.
const BACKEND_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

export type LoginMode = "development" | "production";

export function loginUrl(mode?: LoginMode): string {
  const base = BACKEND_BASE || (typeof window !== "undefined" ? window.location.origin : "");
  const url = new URL("/api/v1/auth/login", base || "http://localhost:3001");

  const resolvedMode =
    mode ??
    (process.env.NODE_ENV === "development" ||
    (typeof window !== "undefined" &&
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"))
      ? "development"
      : undefined);

  if (resolvedMode) {
    url.searchParams.set("mode", resolvedMode);
  }

  return url.toString();
}

export function login(mode?: LoginMode): void {
  window.location.href = loginUrl(mode);
}


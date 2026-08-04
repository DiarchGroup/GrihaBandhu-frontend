import { cache } from "react";
import { cookies } from "next/headers";

// The backend rotates wos_session on nearly every authenticated call, returning
// the new value via Set-Cookie. Any server-side caller that does NOT carry the
// rotation forward sends a superseded cookie on its next request and gets
// "Missing session" — which reads as an authorization failure but is not one.
// Shared here so every path handles it identically.
const SESSION_COOKIE = "wos_session";

export type RotatedCookie = { value: string; maxAge?: number; expires?: Date };

export function parseRotatedSession(res: Response): RotatedCookie | null {
  const headers = res?.headers as any;
  if (!headers) return null;

  // getSetCookie() returns each Set-Cookie separately; a plain .get() folds them
  // into one comma-joined string and corrupts values.
  const raw: string[] =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : typeof headers.get === "function" && headers.get("set-cookie")
        ? [headers.get("set-cookie")!]
        : [];
  if (!Array.isArray(raw)) return null;

  const line = raw.find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!line) return null;

  const parts = line.split(";").map((p) => p.trim());
  const value = parts[0].slice(SESSION_COOKIE.length + 1);
  // An empty value means the backend is clearing the session (logout), not rotating.
  if (!value) return null;

  const out: RotatedCookie = { value };
  for (const p of parts.slice(1)) {
    const [k, v] = p.split("=");
    const key = k.toLowerCase();
    if (key === "max-age" && v) out.maxAge = Number(v);
    else if (key === "expires" && v) out.expires = new Date(v);
  }
  return out;
}

export function persistRotatedCookie(
  rotated: RotatedCookie,
  store: Awaited<ReturnType<typeof cookies>>
): void {
  try {
    store.set({
      name: SESSION_COOKIE,
      value: rotated.value,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      ...(rotated.maxAge !== undefined ? { maxAge: rotated.maxAge } : {}),
      ...(rotated.expires !== undefined ? { expires: rotated.expires } : {}),
    });
  } catch {
    // Read-only (SSR render); /api/session/sync covers this path.
  }
}

export function replaceSessionCookie(cookieHeader: string, value: string): string {
  const parts = cookieHeader.split("; ").filter(Boolean);
  const idx = parts.findIndex((p) => p.startsWith(`${SESSION_COOKIE}=`));
  const next = `${SESSION_COOKIE}=${value}`;
  if (idx === -1) parts.push(next);
  else parts[idx] = next;
  return parts.join("; ");
}

// Per-request holder for the freshest session value seen. cookies() returns a
// snapshot taken before any rotation this render, so later callers must read the
// rotated value from here. cache() scopes it to one request — a module-level
// variable would leak sessions across concurrent users.
const sessionBox = cache((): { value: string | null } => ({ value: null }));

// The cookie header to send, with any rotation from earlier in this request
// applied over the original snapshot.
export async function currentCookieHeader(): Promise<string> {
  const header = (await cookies()).toString();
  const rotated = sessionBox().value;
  return rotated ? replaceSessionCookie(header, rotated) : header;
}

// Record a rotation so subsequent calls in this request use the new value, and
// persist it to the browser when the context allows writes.
export function noteRotation(
  res: Response,
  store?: Awaited<ReturnType<typeof cookies>>
): void {
  const rotated = parseRotatedSession(res);
  if (!rotated) return;
  sessionBox().value = rotated.value;
  if (store) persistRotatedCookie(rotated, store);
}

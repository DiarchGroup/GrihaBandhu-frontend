import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getRoleFromUser } from "@/lib/roles";

export const dynamic = "force-dynamic";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const SESSION_COOKIE = "wos_session";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    if (!cookieHeader) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
      method: "GET",
      headers: { cookie: cookieHeader, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    let role: string | undefined;
    let user: { organizationId?: string; orgRoles?: string[]; isPlatformAdmin?: boolean } | undefined;
    if (res.ok) {
      const body = await res.json().catch(() => null);
      const u = body?.user ?? body?.data ?? body;
      if (u) {
        const orgRoles = Array.isArray(u.orgRoles ?? u.org_roles)
          ? (u.orgRoles ?? u.org_roles).map(String)
          : undefined;
        user = {
          organizationId: u.organizationId ?? u.organization_id ?? u.org_id,
          orgRoles,
          isPlatformAdmin: u.isPlatformAdmin ?? u.is_platform_admin,
        };
        role = getRoleFromUser({ email: u.email, orgRoles, isPlatformAdmin: user.isPlatformAdmin });
      }
    }

    const rotated = parseRotatedSession(res);
    const response = NextResponse.json(
      { authenticated: res.ok, role, user },
      { status: 200 }
    );
    if (rotated) {
      response.cookies.set({
        name: SESSION_COOKIE,
        value: rotated.value,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        ...(rotated.maxAge !== undefined ? { maxAge: rotated.maxAge } : {}),
        ...(rotated.expires !== undefined ? { expires: rotated.expires } : {}),
      });
    }
    return response;
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
}

type RotatedCookie = { value: string; maxAge?: number; expires?: Date };
function parseRotatedSession(res: Response): RotatedCookie | null {
  const raw: string[] =
    typeof (res.headers as { getSetCookie?: () => string[] }).getSetCookie === "function"
      ? (res.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
      : res.headers.get("set-cookie")
        ? [res.headers.get("set-cookie")!]
        : [];

  const line = raw.find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!line) return null;

  const parts = line.split(";").map((p) => p.trim());
  const value = parts[0].slice(SESSION_COOKIE.length + 1);
  if (!value) return null; // empty value = session cleared (logout), don't persist

  const out: RotatedCookie = { value };
  for (const p of parts.slice(1)) {
    const [k, v] = p.split("=");
    const key = k.toLowerCase();
    if (key === "max-age" && v) out.maxAge = Number(v);
    else if (key === "expires" && v) out.expires = new Date(v);
  }
  return out;
}

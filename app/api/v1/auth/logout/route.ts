import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const BACKEND_ORIGIN =
  process.env.BACKEND_ORIGIN ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:3000";

const SESSION_COOKIE = "wos_session";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  let returnTo = "/?from=logout";
  try {
    const body = await req.json().catch(() => null);
    if (body?.returnTo) returnTo = body.returnTo;
  } catch {}

  let backendUrl: string | null = null;

  // Forward logout request to backend if available
  try {
    const res = await fetch(`${BACKEND_ORIGIN}/api/v1/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
      },
      body: JSON.stringify({ returnTo }),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });

    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.url) backendUrl = data.url;
    }
  } catch {
    // Backend offline or unreachable — proceed with local session clearance
  }

  const response = NextResponse.json(
    { ok: true, url: backendUrl },
    { status: 200 }
  );

  // Expire session cookie
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
    secure: process.env.NODE_ENV === "production",
  });

  // Mark logout intent for landing page guard
  response.cookies.set({
    name: "from_logout",
    value: "1",
    sameSite: "lax",
    path: "/",
    maxAge: 60,
  });

  response.cookies.set({
    name: "from_logo",
    value: "1",
    sameSite: "lax",
    path: "/",
    maxAge: 60,
  });

  // Clear project cookies
  response.cookies.set({
    name: "grihabandhu_active_project_id",
    value: "",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  response.cookies.set({
    name: "grb_last_admin_project",
    value: "",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}

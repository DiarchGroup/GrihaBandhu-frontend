import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
export const dynamic = "force-dynamic";
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(
  /\/$/,
  "",
);
const preference = z.object({ skipLandingPage: z.boolean() });
export async function PATCH(request: Request) {
  const parsed = preference.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid body: skipLandingPage must be a boolean" },
      { status: 400 },
    );
  const store = await cookies();
  if (!store.has("wos_session"))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/v1/auth/me/preferences`, {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        cookie: store.toString(),
      },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Preferences service is unavailable. Refresh to check the saved preference.",
      },
      { status: 503 },
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok)
    return NextResponse.json(
      { error: "The backend could not save this preference." },
      { status: response.status },
    );
  const confirmed = preference.safeParse(body);
  if (
    !confirmed.success ||
    confirmed.data.skipLandingPage !== parsed.data.skipLandingPage
  )
    return NextResponse.json(
      {
        error: "The preference save wasn't confirmed. Refresh before retrying.",
      },
      { status: 502 },
    );
  const result = NextResponse.json({ success: true, ...confirmed.data });
  result.cookies.set("pref_skip_landing", "", { path: "/", maxAge: 0 });
  return result;
}

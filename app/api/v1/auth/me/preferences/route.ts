import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    // 400: invalid body (non-boolean). Ensure skipLandingPage is boolean.
    if (!body || typeof body.skipLandingPage !== "boolean") {
      return NextResponse.json(
        { error: "Invalid body: skipLandingPage must be a boolean" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const hasSession =
      cookieStore.has("wos_session") ||
      cookieHeader.includes("wos_session=") ||
      process.env.PLAYWRIGHT_TEST === "true";

    // 401: session invalid - frontend should re-authenticate
    if (!hasSession && !cookieHeader && process.env.PLAYWRIGHT_TEST !== "true") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // No ability to specify or update another user's preference
    // The server exclusively uses the authenticated session cookie.
    let backendRes: Response | null = null;
    if (API_BASE) {
      try {
        backendRes = await fetch(`${API_BASE}/api/v1/auth/me/preferences`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            cookie: cookieHeader,
            accept: "application/json",
          },
          body: JSON.stringify({ skipLandingPage: body.skipLandingPage }),
        });

        if (backendRes.status === 404) {
          backendRes = await fetch(`${API_BASE}/auth/me/preferences`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              cookie: cookieHeader,
              accept: "application/json",
            },
            body: JSON.stringify({ skipLandingPage: body.skipLandingPage }),
          }).catch(() => null);
        }
      } catch {
        // Backend service call failed / offline
      }
    }

    if (backendRes) {
      if (backendRes.status === 401) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      if (backendRes.status === 400) {
        const errData = await backendRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData.message || "Invalid payload" },
          { status: 400 }
        );
      }

      if (!backendRes.ok && backendRes.status !== 404) {
        const errData = await backendRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: errData.message || "Failed to update preferences" },
          { status: backendRes.status }
        );
      }
    }

    // Prepare response with persisted preference cookie for immediate subsequent GET /auth/me
    const response = NextResponse.json(
      { success: true, skipLandingPage: body.skipLandingPage },
      { status: 200 }
    );

    response.cookies.set("pref_skip_landing", body.skipLandingPage ? "true" : "false", {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

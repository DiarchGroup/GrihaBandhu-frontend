import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body.skipLandingPage !== "boolean") {
      return NextResponse.json(
        { error: "Invalid body: skipLandingPage must be a boolean" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    if (!cookieHeader && process.env.PLAYWRIGHT_TEST !== "true") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const backendUrl = `${API_BASE}/api/v1/auth/me/preferences`;
    const res = await fetch(backendUrl, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: cookieHeader,
        accept: "application/json",
      },
      body: JSON.stringify({ skipLandingPage: body.skipLandingPage }),
    });

    if (res.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (res.status === 400) {
      const errData = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: errData.message || "Invalid payload" },
        { status: 400 }
      );
    }

    if (!res.ok) {
      // Fallback for dev / mock backend if route is not implemented on backend host yet
      if (res.status === 404 && process.env.NODE_ENV !== "production") {
        return NextResponse.json(
          { success: true, skipLandingPage: body.skipLandingPage },
          { status: 200 }
        );
      }
      const errData = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: errData.message || "Failed to update preferences" },
        { status: res.status }
      );
    }

    const data = await res.json().catch(() => ({
      success: true,
      skipLandingPage: body.skipLandingPage,
    }));

    return NextResponse.json(data, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

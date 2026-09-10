import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthenticatedUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const hasSession =
      cookieStore.has("wos_session") ||
      cookieHeader.includes("wos_session=") ||
      process.env.PLAYWRIGHT_TEST === "true";

    if (!hasSession && !cookieHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // skipLandingPage is guaranteed boolean
    const skipLandingPage =
      cookieStore.get("pref_skip_landing")?.value === "true" ||
      user.skipLandingPage === true;

    return NextResponse.json(
      {
        ...user,
        skipLandingPage,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

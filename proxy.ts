import { NextResponse, type NextRequest } from "next/server";

export default function proxy(request: NextRequest) {
  const fromLogo =
    request.cookies.get("from_logo")?.value === "1" ||
    request.nextUrl.searchParams.get("from") === "logo" ||
    request.nextUrl.searchParams.get("ref") === "logo";

  const requestHeaders = new Headers(request.headers);
  if (fromLogo) {
    requestHeaders.set("x-from-logo", "1");
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js)$).*)"],
};

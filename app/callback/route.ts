import { handleAuth } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";

// Must return NextResponse (mutable headers): AuthKit mutates response headers,
// and Response.redirect() has immutable headers and throws "TypeError: immutable".
export const GET = handleAuth({
  onError: ({ error, request }) => {
    console.error("AuthKit callback error", error);
    return NextResponse.redirect(new URL("/", request.url));
  },
});

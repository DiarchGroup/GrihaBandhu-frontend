import { NextResponse } from "next/server";
import { z } from "zod";
import { backendWrite } from "@/lib/server/project-access";

const requestSchema = z.object({
  phone: z.string().regex(/^\+91\d{10}$/, "Use the phone number used to request the code."),
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit verification code."),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verification code." },
      { status: 400 },
    );
  }

  const result = await backendWrite("/api/v1/projects/demo/otp/verify", {
    method: "POST",
    body: parsed.data,
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message ?? "Could not create the demo project." },
      { status: result.status || 503 },
    );
  }

  return NextResponse.json(result.data, { status: result.status });
}

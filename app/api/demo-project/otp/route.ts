import { NextResponse } from "next/server";
import { z } from "zod";
import { backendWrite } from "@/lib/server/project-access";

const requestSchema = z.object({
  phone: z.string().regex(/^\+91\d{10}$/, "Use an Indian phone number, e.g. +919876543210."),
  projectName: z.string().trim().min(1).max(120),
  location: z.string().trim().min(1).max(160),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid demo project details." },
      { status: 400 },
    );
  }

  console.log("[demo/otp/send] Incoming request:", parsed.data);
  const result = await backendWrite("/api/v1/projects/demo/otp", {
    method: "POST",
    body: parsed.data,
  });
  console.log("[demo/otp/send] Backend result:", result);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message ?? "Could not send the verification code." },
      { status: result.status || 503 },
    );
  }

  return NextResponse.json(result.data, { status: result.status });
}

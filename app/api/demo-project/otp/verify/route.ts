import { NextResponse } from "next/server";
import { z } from "zod";
import { backendWrite } from "@/lib/server/project-access";
import { DEFAULT_PROJECT_ID } from "@/lib/server/project-context";

const requestSchema = z.object({
  phone: z.string().regex(/^\+91\d{10}$/, "Use the phone number used to request the code."),
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit verification code."),
  projectName: z.string().trim().min(1).max(120).optional(),
  location: z.string().trim().min(1).max(160).optional(),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verification code." },
      { status: 400 },
    );
  }

  // NestJS endpoint strictly forbids non-whitelisted properties (whitelist: true, forbidNonWhitelisted: true).
  // Send only phone and code to backendWrite.
  const result = await backendWrite("/api/v1/projects/demo/otp/verify", {
    method: "POST",
    body: {
      phone: parsed.data.phone,
      code: parsed.data.code,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message ?? "Invalid or expired verification code." },
      { status: result.status > 0 ? result.status : 400 },
    );
  }

  const data: any = result.data;
  const returnedId = data?.id || data?.projectId || data?.project?.id || "";
  return NextResponse.json(
    {
      ...data,
      id: returnedId,
      projectId: returnedId,
      projectName: parsed.data.projectName || data?.projectName || "Demo Project",
      location: parsed.data.location || data?.location || "Patna, Bihar",
      isDemo: true,
    },
    { status: result.status || 200 },
  );
}

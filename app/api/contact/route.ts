import { ok, handleApiError } from "@/lib/server/http";
import { saveContactMessage } from "@/lib/server/repositories";
import { contactSchema } from "@/lib/server/validation";

import { prisma } from "@/lib/server/prisma";

const BACKEND_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? process.env.API_BASE_URL ?? "").replace(/\/$/, "");

export async function GET() {
  try {
    const messages = await prisma.contact_messages.findMany({
      orderBy: { created_at: "desc" },
    });
    if (messages && messages.length > 0) {
      return ok(messages);
    }
  } catch {
    // Database offline or table empty
  }

  // If external backend is configured, attempt to fetch live inquiries
  if (BACKEND_BASE) {
    try {
      const res = await fetch(`${BACKEND_BASE}/api/v1/contact`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.inquiries)
            ? data.inquiries
            : Array.isArray(data?.data)
              ? data.data
              : [];
        if (list.length > 0) {
          return ok(list);
        }
      }
    } catch {
      // Backend unavailable
    }
  }

  // Return real data (empty array when no inquiries submitted yet)
  return ok([]);
}

export async function POST(request: Request) {
  try {
    const input = contactSchema.parse(await request.json());
    return ok(await saveContactMessage(input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

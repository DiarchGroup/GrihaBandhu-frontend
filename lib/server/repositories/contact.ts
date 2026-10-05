import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/server/prisma";

import { nowIso } from "./shared";

export async function saveContactMessage(input: {
  name: string;
  phone: string;
  email?: string;
  city?: string;
  plotSize?: string;
  helpType: string;
  message?: string;
}) {
  const id = `contact_${randomUUID()}`;
  const details = [
    input.plotSize ? `Plot size: ${input.plotSize}` : null,
    input.message,
  ].filter(Boolean).join("\n\n");

  try {
    await prisma.contact_messages.create({
      data: {
        id,
        name: input.name,
        phone: input.phone,
        email: input.email ?? "",
        city: input.city ?? "",
        help_type: input.helpType,
        message: details,
        created_at: nowIso(),
      },
    });
  } catch (error: any) {
    console.warn(`[Contact Message Received] (Local DB offline: ${error?.code ?? error?.message ?? "unavailable"})`, {
      id,
      name: input.name,
      phone: input.phone,
      email: input.email,
      city: input.city,
      plotSize: input.plotSize,
      helpType: input.helpType,
      message: details,
    });
  }

  return { id, success: true };
}

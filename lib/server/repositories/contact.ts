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
  await prisma.contact_messages.create({
    data: {
      id,
      name: input.name,
      phone: input.phone,
      email: input.email ?? "",
      city: input.city ?? "",
      ...({ plot_size: input.plotSize ?? "" } as Record<string, unknown>),
      help_type: input.helpType,
      message: input.message ?? "",
      created_at: nowIso(),
    },
  });
  return { id };
}

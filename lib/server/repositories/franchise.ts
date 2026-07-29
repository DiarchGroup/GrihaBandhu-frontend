import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/server/prisma";

import { nowIso } from "./shared";

export async function saveFranchiseApplication(input: { name: string; phone: string; city?: string }) {
  const id = `franchise_${randomUUID()}`;
  await prisma.franchise_applications.create({
    data: { id, name: input.name, phone: input.phone, city: input.city ?? "", created_at: nowIso() },
  });
  return { id };
}
